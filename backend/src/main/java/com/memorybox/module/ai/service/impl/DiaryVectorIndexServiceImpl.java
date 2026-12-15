package com.memorybox.module.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.memorybox.module.ai.client.AiApiClient;
import com.memorybox.module.ai.dto.RagIndexStatusResponse;
import com.memorybox.module.ai.entity.DiaryEmbeddingChunk;
import com.memorybox.module.ai.mapper.DiaryEmbeddingChunkMapper;
import com.memorybox.module.ai.service.DiaryVectorIndexService;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.mapper.DiaryMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class DiaryVectorIndexServiceImpl implements DiaryVectorIndexService {

    private static final int MAX_CHUNK_SIZE = 260;
    private static final int CHUNK_OVERLAP = 48;
    private static final int MIN_CHUNK_LENGTH = 12;
    private static final int LOCAL_EMBEDDING_DIM = 128;
    private static final int MAX_SEARCH_CHUNKS = 5000;

    private final DiaryEmbeddingChunkMapper diaryEmbeddingChunkMapper;
    private final DiaryMapper diaryMapper;
    private final AiApiClient aiApiClient;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void upsertDiary(Long userId, Diary diary, String plainContent) {
        if (userId == null || diary == null || diary.getId() == null) {
            return;
        }
        if (!Objects.equals(userId, diary.getUserId())) {
            return;
        }
        try {
            removeDiary(userId, diary.getId());
            String content = resolveContent(userId, diary, plainContent);
            if (!StringUtils.hasText(content)) {
                return;
            }
            indexDiary(userId, diary, content);
        } catch (Exception ex) {
            log.warn("Upsert vector index failed: userId={}, diaryId={}", userId, diary.getId(), ex);
        }
    }

    @Override
    public void removeDiary(Long userId, Long diaryId) {
        if (userId == null || diaryId == null) {
            return;
        }
        try {
            diaryEmbeddingChunkMapper.delete(new LambdaQueryWrapper<DiaryEmbeddingChunk>()
                    .eq(DiaryEmbeddingChunk::getUserId, userId)
                    .eq(DiaryEmbeddingChunk::getDiaryId, diaryId));
        } catch (Exception ex) {
            log.warn("Remove vector index failed: userId={}, diaryId={}", userId, diaryId, ex);
        }
    }

    @Override
    public List<VectorHit> searchRelevantChunks(Long userId, String question, int topK, double minScore) {
        if (userId == null || !StringUtils.hasText(question) || topK <= 0) {
            return Collections.emptyList();
        }

        EmbeddingPayload questionEmbedding = buildEmbedding(question);
        if (questionEmbedding.vector().isEmpty()) {
            return Collections.emptyList();
        }

        List<DiaryEmbeddingChunk> chunks = diaryEmbeddingChunkMapper.selectList(
                new LambdaQueryWrapper<DiaryEmbeddingChunk>()
                        .eq(DiaryEmbeddingChunk::getUserId, userId)
                        .orderByDesc(DiaryEmbeddingChunk::getUpdatedAt)
                        .last("LIMIT " + MAX_SEARCH_CHUNKS)
        );
        if (chunks.isEmpty()) {
            return Collections.emptyList();
        }

        List<VectorHit> allHits = new ArrayList<>(chunks.size());
        for (DiaryEmbeddingChunk chunk : chunks) {
            List<Double> vector = parseEmbedding(chunk.getEmbeddingJson());
            if (vector.isEmpty()) {
                continue;
            }
            double score = cosineSimilarity(questionEmbedding.vector(), vector);
            if (Double.isNaN(score)) {
                continue;
            }
            allHits.add(new VectorHit(
                    chunk.getDiaryId(),
                    chunk.getChunkIndex(),
                    score,
                    chunk.getChunkText(),
                    chunk.getTitle(),
                    chunk.getDiaryDate(),
                    chunk.getMood()
            ));
        }
        if (allHits.isEmpty()) {
            return Collections.emptyList();
        }

        allHits.sort((a, b) -> Double.compare(
                b.score() != null ? b.score() : -1d,
                a.score() != null ? a.score() : -1d
        ));

        int maxHits = Math.max(1, topK) * 3;
        List<VectorHit> qualified = allHits.stream()
                .filter(item -> item.score() != null && item.score() >= minScore)
                .limit(maxHits)
                .toList();
        if (!qualified.isEmpty()) {
            return qualified;
        }

        return allHits.stream().limit(Math.min(maxHits, allHits.size())).toList();
    }

    @Override
    public RagIndexStatusResponse getStatus(Long userId) {
        RagIndexStatusResponse response = new RagIndexStatusResponse();

        // 加密日记不参与索引，不计入覆盖率分母
        long totalDiaries = Optional.ofNullable(diaryMapper.selectCount(
                new LambdaQueryWrapper<Diary>()
                        .eq(Diary::getUserId, userId)
                        .isNull(Diary::getDeletedAt)
                        .and(w -> w.isNull(Diary::getIsEncrypted).or().eq(Diary::getIsEncrypted, false))
        )).orElse(0L);

        long totalChunks = Optional.ofNullable(diaryEmbeddingChunkMapper.selectCount(
                new LambdaQueryWrapper<DiaryEmbeddingChunk>()
                        .eq(DiaryEmbeddingChunk::getUserId, userId)
        )).orElse(0L);

        Long indexedDiaries = queryLong(
                "SELECT COUNT(DISTINCT diary_id) FROM ai_diary_embeddings WHERE user_id = ?",
                userId
        );
        LocalDateTime lastIndexedAt = queryDateTime(
                "SELECT MAX(updated_at) FROM ai_diary_embeddings WHERE user_id = ?",
                userId
        );
        Integer vectorDimension = queryInteger(
                "SELECT embedding_dim FROM ai_diary_embeddings WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
                userId
        );
        String model = queryString(
                "SELECT model FROM ai_diary_embeddings WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
                userId
        );

        long indexedDiaryCount = indexedDiaries == null ? 0L : indexedDiaries;
        long unindexed = Math.max(totalDiaries - indexedDiaryCount, 0L);
        double coverage = totalDiaries <= 0 ? 0d : (indexedDiaryCount * 100.0) / totalDiaries;

        response.setTotalDiaries(totalDiaries);
        response.setIndexedDiaries(indexedDiaryCount);
        response.setUnindexedDiaries(unindexed);
        response.setTotalChunks(totalChunks);
        response.setCoverageRate(round1(coverage));
        response.setVectorDimension(vectorDimension);
        response.setEmbeddingModel(StringUtils.hasText(model) ? model : "n/a");
        response.setLastIndexedAt(lastIndexedAt);
        return response;
    }

    @Override
    public RagIndexStatusResponse rebuildUserIndex(Long userId) {
        if (userId == null) {
            return new RagIndexStatusResponse();
        }
        try {
            diaryEmbeddingChunkMapper.delete(new LambdaQueryWrapper<DiaryEmbeddingChunk>()
                    .eq(DiaryEmbeddingChunk::getUserId, userId));

            List<Diary> diaries = diaryMapper.selectList(new LambdaQueryWrapper<Diary>()
                    .eq(Diary::getUserId, userId)
                    .isNull(Diary::getDeletedAt)
                    .orderByDesc(Diary::getDiaryDate)
                    .orderByDesc(Diary::getId));

            for (Diary diary : diaries) {
                String content = resolveContent(userId, diary, null);
                if (!StringUtils.hasText(content)) {
                    continue;
                }
                indexDiary(userId, diary, content);
            }
        } catch (Exception ex) {
            log.warn("Rebuild vector index failed: userId={}", userId, ex);
        }
        return getStatus(userId);
    }

    private void indexDiary(Long userId, Diary diary, String content) {
        String source = mergeTitleAndContent(diary.getTitle(), content);
        List<String> chunks = splitChunks(source);
        for (int i = 0; i < chunks.size(); i++) {
            String chunkText = chunks.get(i);
            EmbeddingPayload payload = buildEmbedding(chunkText);
            if (payload.vector().isEmpty()) {
                continue;
            }

            DiaryEmbeddingChunk chunk = new DiaryEmbeddingChunk();
            chunk.setUserId(userId);
            chunk.setDiaryId(diary.getId());
            chunk.setChunkIndex(i);
            chunk.setTitle(diary.getTitle());
            chunk.setDiaryDate(diary.getDiaryDate());
            chunk.setMood(diary.getMood());
            chunk.setChunkText(chunkText);
            chunk.setSnippet(buildSnippet(chunkText));
            chunk.setEmbeddingJson(toJson(payload.vector()));
            chunk.setEmbeddingDim(payload.vector().size());
            chunk.setModel(payload.model());
            diaryEmbeddingChunkMapper.insert(chunk);
        }
    }

    private String resolveContent(Long userId, Diary diary, String plainContent) {
        // 加密日记不建索引：避免明文写入 chunk_text/snippet，也避免发送给第三方 Embedding 接口
        if (Boolean.TRUE.equals(diary.getIsEncrypted())) {
            return null;
        }
        return StringUtils.hasText(plainContent) ? plainContent : diary.getContent();
    }

    private String mergeTitleAndContent(String title, String content) {
        String plain = content == null ? "" : content.trim();
        if (!StringUtils.hasText(title)) {
            return plain;
        }
        return title.trim() + "\n" + plain;
    }

    private List<String> splitChunks(String text) {
        if (!StringUtils.hasText(text)) {
            return Collections.emptyList();
        }
        String normalized = text.replace("\r", "")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
        if (normalized.length() <= MAX_CHUNK_SIZE) {
            return List.of(normalized);
        }

        List<String> chunks = new ArrayList<>();
        int len = normalized.length();
        int start = 0;
        while (start < len) {
            int rawEnd = Math.min(len, start + MAX_CHUNK_SIZE);
            int end = rawEnd;
            if (rawEnd < len) {
                int lookBackLimit = Math.max(start + MIN_CHUNK_LENGTH, rawEnd - 40);
                for (int i = rawEnd; i >= lookBackLimit; i--) {
                    char c = normalized.charAt(i - 1);
                    if (isSentenceBreak(c)) {
                        end = i;
                        break;
                    }
                }
            }

            if (end <= start) {
                end = rawEnd;
            }

            String chunk = normalized.substring(start, end).trim();
            if (chunk.length() >= MIN_CHUNK_LENGTH) {
                chunks.add(chunk);
            }

            if (end >= len) {
                break;
            }
            start = Math.max(start + MIN_CHUNK_LENGTH, end - CHUNK_OVERLAP);
        }

        if (chunks.isEmpty()) {
            chunks.add(normalized);
        }
        return chunks;
    }

    private boolean isSentenceBreak(char c) {
        return c == '。' || c == '！' || c == '？'
                || c == ';' || c == '；' || c == ','
                || c == '，' || c == '\n' || c == '.';
    }

    private EmbeddingPayload buildEmbedding(String text) {
        if (!StringUtils.hasText(text)) {
            return new EmbeddingPayload(Collections.emptyList(), "n/a");
        }
        try {
            List<Double> remote = aiApiClient.embedding(text);
            List<Double> normalized = normalizeVector(remote);
            if (!normalized.isEmpty()) {
                return new EmbeddingPayload(normalized, "remote-embedding");
            }
        } catch (Exception ex) {
            log.warn("Remote embedding failed, fallback to local hash embedding");
        }
        return new EmbeddingPayload(buildLocalEmbedding(text, LOCAL_EMBEDDING_DIM), "local-hash-128");
    }

    private List<Double> buildLocalEmbedding(String text, int dim) {
        if (!StringUtils.hasText(text) || dim <= 0) {
            return Collections.emptyList();
        }
        double[] vector = new double[dim];
        int[] cps = text.trim().toLowerCase(Locale.ROOT).codePoints().toArray();
        for (int i = 0; i < cps.length; i++) {
            int cp = cps[i];
            int idx = Math.floorMod((cp * 31) ^ (i * 17), dim);
            vector[idx] += 1.0;
            if (i + 1 < cps.length) {
                int bigram = Math.floorMod((cp * 131) ^ cps[i + 1] ^ (i * 13), dim);
                vector[bigram] += 0.65;
            }
        }
        return normalizeVector(vector);
    }

    private List<Double> normalizeVector(List<Double> vector) {
        if (vector == null || vector.isEmpty()) {
            return Collections.emptyList();
        }
        double[] raw = new double[vector.size()];
        for (int i = 0; i < vector.size(); i++) {
            raw[i] = vector.get(i) == null ? 0d : vector.get(i);
        }
        return normalizeVector(raw);
    }

    private List<Double> normalizeVector(double[] raw) {
        if (raw == null || raw.length == 0) {
            return Collections.emptyList();
        }
        double norm = 0d;
        for (double value : raw) {
            norm += value * value;
        }
        norm = Math.sqrt(norm);
        if (norm <= 1e-9) {
            return Collections.emptyList();
        }
        List<Double> normalized = new ArrayList<>(raw.length);
        for (double value : raw) {
            normalized.add(value / norm);
        }
        return normalized;
    }

    private List<Double> parseEmbedding(String embeddingJson) {
        if (!StringUtils.hasText(embeddingJson)) {
            return Collections.emptyList();
        }
        try {
            List<?> raw = objectMapper.readValue(embeddingJson, List.class);
            if (raw == null || raw.isEmpty()) {
                return Collections.emptyList();
            }
            List<Double> vector = new ArrayList<>(raw.size());
            for (Object item : raw) {
                if (item instanceof Number number) {
                    vector.add(number.doubleValue());
                }
            }
            return vector;
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    private double cosineSimilarity(List<Double> query, List<Double> target) {
        if (query == null || target == null || query.isEmpty() || target.isEmpty()) {
            return Double.NaN;
        }
        int size = Math.min(query.size(), target.size());
        if (size == 0) {
            return Double.NaN;
        }
        double dot = 0d;
        double qNorm = 0d;
        double tNorm = 0d;
        for (int i = 0; i < size; i++) {
            double q = query.get(i);
            double t = target.get(i);
            dot += q * t;
            qNorm += q * q;
            tNorm += t * t;
        }
        if (qNorm <= 1e-9 || tNorm <= 1e-9) {
            return Double.NaN;
        }
        return dot / (Math.sqrt(qNorm) * Math.sqrt(tNorm));
    }

    private String buildSnippet(String chunkText) {
        if (!StringUtils.hasText(chunkText)) {
            return "";
        }
        String clean = chunkText.replaceAll("\\s+", " ").trim();
        if (clean.length() <= 90) {
            return clean;
        }
        return clean.substring(0, 90) + "...";
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private Long queryLong(String sql, Long userId) {
        try {
            return jdbcTemplate.queryForObject(sql, Long.class, userId);
        } catch (Exception ex) {
            return 0L;
        }
    }

    private Integer queryInteger(String sql, Long userId) {
        try {
            return jdbcTemplate.queryForObject(sql, Integer.class, userId);
        } catch (Exception ex) {
            return null;
        }
    }

    private String queryString(String sql, Long userId) {
        try {
            return jdbcTemplate.queryForObject(sql, String.class, userId);
        } catch (Exception ex) {
            return null;
        }
    }

    private LocalDateTime queryDateTime(String sql, Long userId) {
        try {
            return jdbcTemplate.queryForObject(sql, LocalDateTime.class, userId);
        } catch (Exception ex) {
            return null;
        }
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private record EmbeddingPayload(List<Double> vector, String model) {}
}
