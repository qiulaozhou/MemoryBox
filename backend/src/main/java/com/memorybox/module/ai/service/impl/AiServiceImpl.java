package com.memorybox.module.ai.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.memorybox.module.ai.client.AiApiClient;
import com.memorybox.module.ai.dto.*;
import com.memorybox.module.ai.entity.AiResult;
import com.memorybox.module.ai.mapper.AiResultMapper;
import com.memorybox.module.ai.service.AiService;
import com.memorybox.module.ai.service.DiaryVectorIndexService;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.mapper.DiaryMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiServiceImpl implements AiService {

    private static final Pattern CHINESE_TERM_PATTERN = Pattern.compile("[\\p{IsHan}]{2,6}");
    private static final Pattern ENGLISH_TERM_PATTERN = Pattern.compile("[a-zA-Z]{3,20}");
    private static final Set<String> INSIGHT_STOP_WORDS = Set.of(
            "\u4eca\u5929", "\u6628\u5929", "\u660e\u5929", "\u81ea\u5df1", "\u6211\u4eec", "\u4f60\u4eec", "\u4ed6\u4eec",
            "\u89c9\u5f97", "\u611f\u89c9", "\u7136\u540e", "\u56e0\u4e3a", "\u6240\u4ee5", "\u8fd9\u4e2a", "\u90a3\u4e2a",
            "\u4e8b\u60c5", "\u751f\u6d3b", "\u5de5\u4f5c", "\u5b66\u4e60", "\u65e5\u8bb0", "\u8bb0\u5f55", "\u5185\u5bb9",
            "today", "yesterday", "tomorrow", "really", "thing", "things", "with", "from", "that", "this"
    );

    private final AiApiClient aiApiClient;
    private final AiResultMapper aiResultMapper;
    private final DiaryMapper diaryMapper;
    private final DiaryVectorIndexService diaryVectorIndexService;
    private final ObjectMapper objectMapper;

    // ─── 1. AI润色 ───────────────────────────────────────────────────────────

    @Override
    public PolishResponse polish(Long userId, PolishRequest request) {
        String normalizedLevel = normalizePolishLevel(request.getLevel());
        String inputHash = md5(request.getContent() + request.getStyle() + normalizedLevel);

        AiResult cached = getCachedResult(userId, "polish", inputHash);
        if (cached != null) {
            PolishResponse result = parseJson(cached.getResult(), PolishResponse.class);
            if (result != null) return result;
        }

        Map<String, String> styleMap = Map.of(
                "literary",  "文学散文风，细腻优美，富有意境与画面感",
                "casual",    "自然口语风，贴近原文语气，轻松自然",
                "concise",   "简洁克制风，去除冗余，保留核心情感",
                "classical", "古典诗意风，融入古风意象，典雅含蓄"
        );
        Map<String, String> levelMap = Map.of(
                "light",    "微调，保持原文结构，仅优化表达",
                "moderate", "适中润色，可调整句式，提升整体质感",
                "rewrite",  "大幅重写，在保留核心内容前提下全面提升"
        );

        String styleDesc = styleMap.getOrDefault(request.getStyle(), styleMap.get("literary"));
        String levelDesc = levelMap.getOrDefault(normalizedLevel, levelMap.get("moderate"));

        String prompt = String.format(
                "你是一个专业的文字润色助手。请将以下日记内容按照【%s】进行【%s】。\n" +
                "要求：\n" +
                "1. 只返回润色后的正文，不要加任何解释、前缀或标题\n" +
                "2. 保留原文的核心事件和情感，不要添加原文中没有的内容\n" +
                "3. 保持第一人称视角\n\n" +
                "原文：\n%s",
                styleDesc, levelDesc, request.getContent()
        );

        String polished = aiApiClient.chatSimple(null, prompt);
        PolishResponse response = new PolishResponse(request.getContent(), polished.trim());
        saveCachedResult(userId, "polish", null, null, null, inputHash, toJson(response));
        return response;
    }

    private String normalizePolishLevel(String level) {
        if (!StringUtils.hasText(level)) {
            return "moderate";
        }
        if ("heavy".equalsIgnoreCase(level)) {
            return "rewrite";
        }
        return level.toLowerCase(Locale.ROOT);
    }

    // ─── 2. 情感识别 ─────────────────────────────────────────────────────────

    @Override
    public EmotionResponse analyzeEmotion(Long userId, EmotionRequest request) {
        String inputHash = md5(request.getContent());

        AiResult cached = getCachedResult(userId, "emotion", inputHash);
        if (cached != null) {
            EmotionResponse result = parseJson(cached.getResult(), EmotionResponse.class);
            if (result != null) return result;
        }

        String prompt = String.format(
                "分析以下日记内容的主要情绪，从以下10种情绪中选择最匹配的一种：\n" +
                "happy(快乐) / calm(平静) / moved(感动) / sad(难过) / annoyed(烦躁) / " +
                "excited(兴奋) / tired(疲惫) / thinking(思考) / anxious(焦虑) / bliss(幸福)\n\n" +
                "只返回英文情绪标签，不要返回其他任何内容。\n\n" +
                "日记内容：\n%s",
                request.getContent()
        );

        String result = aiApiClient.chatSimple(null, prompt).trim().toLowerCase();

        List<String> validMoods = List.of("happy", "calm", "moved", "sad", "annoyed",
                "excited", "tired", "thinking", "anxious", "bliss");
        String mood = validMoods.contains(result) ? result : "calm";

        EmotionResponse response = new EmotionResponse(mood, 0.85);
        saveCachedResult(userId, "emotion", null, null, null, inputHash, toJson(response));
        return response;
    }

    // ─── 3. 智能标签推荐 ─────────────────────────────────────────────────────

    @Override
    public TagSuggestResponse suggestTags(Long userId, TagSuggestRequest request) {
        String inputHash = md5(request.getContent() + String.join(",", request.getExistingTags()));

        AiResult cached = getCachedResult(userId, "tag_suggest", inputHash);
        if (cached != null) {
            TagSuggestResponse result = parseJson(cached.getResult(), TagSuggestResponse.class);
            if (result != null) return result;
        }

        String existingTagsStr = request.getExistingTags().isEmpty()
                ? "（暂无已有标签）"
                : String.join("、", request.getExistingTags());

        String prompt = String.format(
                "根据以下日记内容，完成两个任务：\n" +
                "1. 从【已有标签列表】中选出最匹配的3-5个标签\n" +
                "2. 如果已有标签不够匹配，建议1-2个新标签名称（简短，2-4字）\n\n" +
                "只返回如下JSON格式，不要有其他内容：\n" +
                "{\"recommended\":[\"标签1\",\"标签2\"],\"newSuggestions\":[\"新标签\"]}\n\n" +
                "已有标签列表：%s\n\n" +
                "日记内容：\n%s",
                existingTagsStr, request.getContent()
        );

        String rawResult = aiApiClient.chatSimple(null, prompt).trim();
        rawResult = rawResult.replaceAll("```json|```", "").trim();

        TagSuggestResponse response;
        try {
            response = objectMapper.readValue(rawResult, TagSuggestResponse.class);
        } catch (Exception e) {
            log.warn("标签推荐结果解析失败，返回空结果: {}", rawResult);
            response = new TagSuggestResponse();
            response.setRecommended(new ArrayList<>());
            response.setNewSuggestions(new ArrayList<>());
        }

        saveCachedResult(userId, "tag_suggest", null, null, null, inputHash, toJson(response));
        return response;
    }

    // ─── 4. 周期时光总结 ─────────────────────────────────────────────────────

    @Override
    public SummaryResponse generateSummary(Long userId, SummaryRequest request) {
        if (!Boolean.TRUE.equals(request.getForceRegenerate())) {
            AiResult cached = getCachedResult(userId, "summary", request.getPeriodKey());
            if (cached != null) {
                SummaryResponse result = parseJson(cached.getResult(), SummaryResponse.class);
                if (result != null) return result;
            }
        }

        LocalDate[] dateRange = calcDateRange(request.getPeriodType(), request.getPeriodKey());
        LocalDate startDate = dateRange[0];
        LocalDate endDate   = dateRange[1];

        List<Diary> diaries = diaryMapper.selectList(
                new LambdaQueryWrapper<Diary>()
                        .eq(Diary::getUserId, userId)
                        .isNull(Diary::getDeletedAt)
                        .ge(Diary::getDiaryDate, startDate)
                        .le(Diary::getDiaryDate, endDate)
                        .orderByAsc(Diary::getDiaryDate)
        );

        if (diaries.isEmpty()) {
            SummaryResponse empty = new SummaryResponse();
            empty.setNarrative("这段时间还没有日记记录，快去写下第一篇吧 ✨");
            empty.setKeyEvents(new ArrayList<>());
            empty.setMoodDistribution(new HashMap<>());
            empty.setTotalCount(0);
            empty.setPeriodKey(request.getPeriodKey());
            return empty;
        }

        Map<String, Integer> moodDist = new LinkedHashMap<>();
        for (Diary d : diaries) {
            if (StringUtils.hasText(d.getMood())) {
                moodDist.merge(d.getMood(), 1, Integer::sum);
            }
        }

        List<SummaryResponse.KeyEvent> keyEvents = diaries.stream()
                .sorted(Comparator.comparingInt(d -> -(d.getWordCount() != null ? d.getWordCount() : 0)))
                .limit(3)
                .map(d -> new SummaryResponse.KeyEvent(
                        d.getDiaryDate().toString(),
                        StringUtils.hasText(d.getTitle()) ? d.getTitle() : "无题",
                        d.getMood(),
                        d.getId()
                ))
                .collect(Collectors.toList());

        StringBuilder diaryContext = new StringBuilder();
        for (Diary d : diaries) {
            diaryContext.append("【").append(d.getDiaryDate()).append("】");
            if (StringUtils.hasText(d.getTitle())) {
                diaryContext.append(" ").append(d.getTitle());
            }
            if (StringUtils.hasText(d.getMood())) {
                diaryContext.append(" (心情:").append(d.getMood()).append(")");
            }
            diaryContext.append("\n");
            if (StringUtils.hasText(d.getContent())) {
                String snippet = d.getContent().length() > 100
                        ? d.getContent().substring(0, 100) + "…"
                        : d.getContent();
                diaryContext.append(snippet).append("\n");
            }
            diaryContext.append("\n");
        }

        String periodDesc = switch (request.getPeriodType()) {
            case "week"  -> request.getPeriodKey() + " 这一周";
            case "month" -> request.getPeriodKey() + " 这个月";
            case "year"  -> request.getPeriodKey() + " 这一年";
            default      -> request.getPeriodKey();
        };

        String prompt = String.format(
                "以下是用户在【%s】期间的日记记录（共%d篇）。\n" +
                "请生成一段150-200字的温暖叙事总结，要求：\n" +
                "1. 提炼这段时间的核心事件和情感基调\n" +
                "2. 语言温暖真诚，像老朋友在回顾这段时光\n" +
                "3. 只返回总结正文，不要标题，不要多余说明\n\n" +
                "日记记录：\n%s",
                periodDesc, diaries.size(), diaryContext
        );

        String narrative = aiApiClient.chatSimple(null, prompt).trim();

        SummaryResponse response = new SummaryResponse();
        response.setNarrative(narrative);
        response.setKeyEvents(keyEvents);
        response.setMoodDistribution(moodDist);
        response.setTotalCount(diaries.size());
        response.setPeriodKey(request.getPeriodKey());

        if (Boolean.TRUE.equals(request.getForceRegenerate())) {
            aiResultMapper.delete(new LambdaQueryWrapper<AiResult>()
                    .eq(AiResult::getUserId, userId)
                    .eq(AiResult::getType, "summary")
                    .eq(AiResult::getPeriodKey, request.getPeriodKey()));
        }
        saveCachedResult(userId, "summary", null, null,
                request.getPeriodKey(), null, toJson(response));
        return response;
    }

    @Override
    public DiaryInsightResponse generateDiaryInsight(Long userId, DiaryInsightRequest request) {
        String content = request.getContent() == null ? "" : request.getContent().trim();
        String tagsJoined = request.getExistingTags() == null
                ? ""
                : String.join(",", request.getExistingTags());
        String inputHash = md5(content + "|" + tagsJoined);

        AiResult cached = getCachedResult(userId, "diary_insight", inputHash);
        if (cached != null) {
            DiaryInsightResponse result = parseJson(cached.getResult(), DiaryInsightResponse.class);
            if (result != null) {
                return result;
            }
        }

        String prompt = String.format(
                "你是日记内容提炼助手。请根据下面文本输出 JSON：\n" +
                "{\"summary\":\"一句话总结\",\"keywords\":[\"关键词1\",\"关键词2\",\"关键词3\"]}\n\n" +
                "要求：\n" +
                "1. summary 必须是一句话，18-40字，口语化但准确。\n" +
                "2. keywords 提取 3-5 个，偏主题词，不要“今天/觉得/然后”等虚词。\n" +
                "3. 只返回 JSON，不要解释。\n\n" +
                "文本：\n%s",
                content
        );

        DiaryInsightResponse response;
        try {
            String raw = aiApiClient.chatSimple(null, prompt).trim();
            raw = raw.replaceAll("```json|```", "").trim();
            response = parseDiaryInsightResponse(raw);
        } catch (Exception ex) {
            response = null;
        }

        if (response == null) {
            response = buildLocalDiaryInsight(content);
        }

        saveCachedResult(userId, "diary_insight", null, null, null, inputHash, toJson(response));
        return response;
    }

    // ─── 5. AI对话式记忆检索 ─────────────────────────────────────────────────

    private DiaryInsightResponse parseDiaryInsightResponse(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }

        try {
            JsonNode node = objectMapper.readTree(raw);
            String summary = node.path("summary").asText("");

            List<String> keywords = new ArrayList<>();
            JsonNode keywordNode = node.path("keywords");
            if (keywordNode.isArray()) {
                for (JsonNode item : keywordNode) {
                    String normalized = normalizeInsightKeyword(item.asText(""));
                    if (StringUtils.hasText(normalized)) {
                        keywords.add(normalized);
                    }
                }
            }

            return normalizeDiaryInsight(summary, keywords);
        } catch (Exception e) {
            log.warn("Parse diary insight response failed: {}", e.getMessage());
            return null;
        }
    }

    private DiaryInsightResponse buildLocalDiaryInsight(String content) {
        String summary = buildLocalSummary(content);
        List<String> keywords = extractInsightKeywords(content, 5);
        DiaryInsightResponse normalized = normalizeDiaryInsight(summary, keywords);
        if (normalized != null) {
            return normalized;
        }

        DiaryInsightResponse fallback = new DiaryInsightResponse();
        fallback.setSummary(buildSnippet(content, 40));
        fallback.setKeywords(new ArrayList<>(List.of("\u65e5\u8bb0", "\u751f\u6d3b")));
        return fallback;
    }

    private DiaryInsightResponse normalizeDiaryInsight(String summary, List<String> keywords) {
        String normalizedSummary = summary == null ? "" : summary
                .replaceAll("[\\r\\n]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (!StringUtils.hasText(normalizedSummary)) {
            return null;
        }
        if (normalizedSummary.length() > 60) {
            normalizedSummary = normalizedSummary.substring(0, 60).trim();
        }

        LinkedHashSet<String> dedupKeywords = new LinkedHashSet<>();
        if (keywords != null) {
            for (String keyword : keywords) {
                String normalized = normalizeInsightKeyword(keyword);
                if (StringUtils.hasText(normalized)) {
                    dedupKeywords.add(normalized);
                }
                if (dedupKeywords.size() >= 5) {
                    break;
                }
            }
        }
        if (dedupKeywords.isEmpty()) {
            dedupKeywords.addAll(extractInsightKeywords(normalizedSummary, 5));
        }

        DiaryInsightResponse response = new DiaryInsightResponse();
        response.setSummary(normalizedSummary);
        response.setKeywords(new ArrayList<>(dedupKeywords));
        return response;
    }

    private String buildLocalSummary(String content) {
        if (!StringUtils.hasText(content)) {
            return "";
        }
        String normalized = content.replace('\r', ' ').replace('\n', ' ').trim();
        String[] segments = normalized.split("[。！？!?；;]");
        for (String segment : segments) {
            String sentence = segment.trim();
            if (!StringUtils.hasText(sentence)) {
                continue;
            }
            if (sentence.length() > 40) {
                return sentence.substring(0, 40).trim();
            }
            return sentence;
        }
        return buildSnippet(normalized, 40);
    }

    private List<String> extractInsightKeywords(String content, int limit) {
        if (!StringUtils.hasText(content)) {
            return Collections.emptyList();
        }
        int safeLimit = Math.max(1, Math.min(8, limit));
        Map<String, Integer> freq = new HashMap<>();
        String normalized = content.replace('\r', ' ').replace('\n', ' ');

        Matcher zhMatcher = CHINESE_TERM_PATTERN.matcher(normalized);
        while (zhMatcher.find()) {
            String token = normalizeInsightKeyword(zhMatcher.group());
            if (!StringUtils.hasText(token) || INSIGHT_STOP_WORDS.contains(token)) {
                continue;
            }
            freq.merge(token, 1, Integer::sum);
        }

        Matcher enMatcher = ENGLISH_TERM_PATTERN.matcher(normalized.toLowerCase(Locale.ROOT));
        while (enMatcher.find()) {
            String token = normalizeInsightKeyword(enMatcher.group());
            if (!StringUtils.hasText(token) || INSIGHT_STOP_WORDS.contains(token)) {
                continue;
            }
            freq.merge(token, 1, Integer::sum);
        }

        return freq.entrySet().stream()
                .sorted((a, b) -> {
                    int byCount = Integer.compare(b.getValue(), a.getValue());
                    if (byCount != 0) {
                        return byCount;
                    }
                    return a.getKey().compareTo(b.getKey());
                })
                .limit(safeLimit)
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());
    }

    private String normalizeInsightKeyword(String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return "";
        }
        String normalized = keyword.trim()
                .replaceAll("^[\\p{Punct}，。！？；：“”‘’（）【】《》、]+", "")
                .replaceAll("[\\p{Punct}，。！？；：“”‘’（）【】《》、]+$", "")
                .trim();
        if (!StringUtils.hasText(normalized)) {
            return "";
        }
        if (normalized.length() > 12) {
            normalized = normalized.substring(0, 12).trim();
        }
        return normalized;
    }

    @Override
    public ChatResponse chat(Long userId, ChatRequest request) {
        String userQuestion = request.getMessage() == null ? "" : request.getMessage().trim();
        DateRange range = StringUtils.hasText(userQuestion) ? inferDateRange(userQuestion) : null;

        String retrievalMode = "none";
        List<RetrievedDiary> retrievedDiaries = new ArrayList<>();

        List<DiaryVectorIndexService.VectorHit> vectorHits = diaryVectorIndexService
                .searchRelevantChunks(userId, userQuestion, 6, 0.28);
        if (!vectorHits.isEmpty()) {
            LinkedHashMap<Long, DiaryVectorIndexService.VectorHit> bestHitByDiary = new LinkedHashMap<>();
            for (DiaryVectorIndexService.VectorHit hit : vectorHits) {
                if (hit == null || hit.diaryId() == null) {
                    continue;
                }
                DiaryVectorIndexService.VectorHit existing = bestHitByDiary.get(hit.diaryId());
                if (existing == null || (hit.score() != null && hit.score() > existing.score())) {
                    bestHitByDiary.put(hit.diaryId(), hit);
                }
            }

            if (!bestHitByDiary.isEmpty()) {
                List<Long> diaryIds = new ArrayList<>(bestHitByDiary.keySet());
                List<Diary> diaries = fetchDiariesByIds(userId, diaryIds);
                for (Diary diary : diaries) {
                    DiaryVectorIndexService.VectorHit hit = bestHitByDiary.get(diary.getId());
                    if (hit == null) {
                        continue;
                    }
                    retrievedDiaries.add(new RetrievedDiary(
                            diary,
                            hit.score(),
                            "vector",
                            buildSnippet(hit.chunkText(), 160)
                    ));
                }
            }

            if (!retrievedDiaries.isEmpty()) {
                retrievalMode = "vector";
            }
        }

        if (retrievedDiaries.isEmpty()) {
            List<Diary> relatedDiaries = new ArrayList<>();
            String keyword = buildChatSearchKeyword(userQuestion);

            try {
                if (StringUtils.hasText(keyword)) {
                    relatedDiaries = diaryMapper.searchDiaries(
                            new Page<>(1, 5),
                            userId,
                            keyword,
                            null,
                            null,
                            null,
                            null,
                            null
                    ).getRecords();
                    if (!relatedDiaries.isEmpty()) {
                        retrievalMode = "keyword";
                    }
                }
            } catch (Exception e) {
                log.warn("Chat full-text search failed, continue with fallback", e);
            }

            if (relatedDiaries.isEmpty() && range != null) {
                try {
                    relatedDiaries = diaryMapper.searchDiaries(
                            new Page<>(1, 5),
                            userId,
                            StringUtils.hasText(keyword) ? keyword : null,
                            null,
                            range.start(),
                            range.end(),
                            null,
                            null
                    ).getRecords();
                    if (!relatedDiaries.isEmpty()) {
                        retrievalMode = "keyword_range";
                    }
                } catch (Exception e) {
                    log.warn("Chat full-text search with date range failed, continue with local scan", e);
                }
            }

            if (relatedDiaries.isEmpty()) {
                relatedDiaries = searchDiariesByScan(userId, userQuestion, keyword, range, 5);
                if (!relatedDiaries.isEmpty()) {
                    retrievalMode = "scan";
                }
            }

            if (relatedDiaries.isEmpty() && range != null) {
                relatedDiaries = listDiariesInRange(userId, range, 5);
                if (!relatedDiaries.isEmpty()) {
                    retrievalMode = "date_range";
                }
            }

            if (relatedDiaries.isEmpty()) {
                relatedDiaries = listRecentDiaries(userId, 10);
                if (!relatedDiaries.isEmpty()) {
                    retrievalMode = "recent_fallback";
                }
            }

            for (Diary diary : relatedDiaries) {
                retrievedDiaries.add(new RetrievedDiary(
                        diary,
                        null,
                        retrievalMode,
                        buildSnippet(diary.getContent(), 160)
                ));
            }
        }

        StringBuilder context = new StringBuilder();
        if (!retrievedDiaries.isEmpty()) {
            boolean fallbackRecent = "recent_fallback".equals(retrievalMode);
            context.append(fallbackRecent
                    ? "以下是用户最近的日记片段（可能不完全相关，用于辅助回答）：\n\n"
                    : "以下是用户日记中与问题相关的内容：\n\n");
            for (RetrievedDiary item : retrievedDiaries) {
                Diary diary = item.diary();
                context.append("【").append(diary.getDiaryDate()).append("】");
                if (StringUtils.hasText(diary.getTitle())) {
                    context.append(diary.getTitle());
                }
                if (item.score() != null) {
                    context.append("（相似度: ").append(String.format(Locale.US, "%.3f", item.score())).append("）");
                }
                context.append("\n");
                context.append(item.snippet()).append("\n\n");
            }
        } else {
            context.append("当前没有可用的日记上下文。\n");
        }

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content",
                "你是用户的私人日记助手，名字叫「记忆盒子」。\n" +
                "根据提供的日记内容回答用户问题。\n" +
                "要求：\n" +
                "1. 回答要自然温暖，不超过250字\n" +
                "2. 如果日记中有相关内容，要具体引用日期和事件\n" +
                "3. 如果上下文不足以确定答案，请明确说明不确定，并提出1个最关键的追问（例如地点/月/关键词）\n" +
                "4. 不要编造日记中没有的内容\n\n" +
                "相关日记内容：\n" + context
        ));

        List<ChatRequest.ChatMessage> history = request.getHistory();
        if (history != null) {
            int start = Math.max(0, history.size() - 10);
            for (int i = start; i < history.size(); i++) {
                ChatRequest.ChatMessage msg = history.get(i);
                messages.add(Map.of("role", msg.getRole(), "content", msg.getContent()));
            }
        }

        messages.add(Map.of("role", "user", "content", request.getMessage()));

        String answer = aiApiClient.chat(messages).trim();

        List<ChatResponse.RelatedDiary> relatedList = retrievedDiaries.stream()
                .map(item -> new ChatResponse.RelatedDiary(
                        item.diary().getId(),
                        StringUtils.hasText(item.diary().getTitle()) ? item.diary().getTitle() : "无题",
                        item.diary().getDiaryDate().toString(),
                        item.diary().getMood(),
                        buildSnippet(item.snippet(), 70),
                        item.score() != null ? round3(item.score()) : null,
                        item.source()
                ))
                .collect(Collectors.toList());

        int retrievedChunks = "vector".equals(retrievalMode)
                ? vectorHits.size()
                : relatedList.size();
        return new ChatResponse(answer, relatedList, retrievalMode, retrievedChunks);
    }

    @Override
    public RagIndexStatusResponse getRagStatus(Long userId) {
        return diaryVectorIndexService.getStatus(userId);
    }

    @Override
    public RagIndexStatusResponse rebuildRagIndex(Long userId) {
        return diaryVectorIndexService.rebuildUserIndex(userId);
    }

    private record DateRange(String start, String end) {}

    private record RetrievedDiary(Diary diary, Double score, String source, String snippet) {}

    private DateRange inferDateRange(String question) {
        try {
            int nowYear = LocalDate.now().getYear();

            if (question.contains("去年")) {
                int year = nowYear - 1;
                return new DateRange(year + "-01-01", year + "-12-31");
            }
            if (question.contains("今年")) {
                int year = nowYear;
                return new DateRange(year + "-01-01", year + "-12-31");
            }

            // 简单识别 “2025年/2025 年”
            String normalized = question.replace(" ", "");
            for (int y = nowYear; y >= nowYear - 10; y--) {
                if (normalized.contains(y + "年")) {
                    return new DateRange(y + "-01-01", y + "-12-31");
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String buildChatSearchKeyword(String question) {
        if (!StringUtils.hasText(question)) {
            return null;
        }
        String q = question.trim();

        // 去掉常见疑问词，避免用整句硬搜
        String cleaned = q
                .replace("我", "")
                .replace("你", "")
                .replace("吗", "")
                .replace("呢", "")
                .replace("呀", "")
                .replace("啊", "")
                .replace("么", "")
                .replace("去年", "")
                .replace("今年", "")
                .replace("上次", "")
                .replace("最近", "")
                .replace("什么时候", "")
                .replace("哪里", "")
                .replace("怎么", "")
                .replace("为什么", "")
                .replace("请问", "")
                .trim();

        // 旅行类问题：补充一组更容易命中的关键词
        if (q.contains("旅游") || q.contains("旅行")) {
            return (cleaned + " 旅游 旅行 出行 景点 酒店 飞机 高铁").trim();
        }

        // 情绪类问题：补充常见表达
        if (q.contains("难过") || q.contains("开心") || q.contains("焦虑") || q.contains("烦") || q.contains("疲惫")) {
            return (cleaned + " 难过 开心 焦虑 烦 脑子 疲惫").trim();
        }

        return cleaned;
    }

    // ─── 私有工具方法 ────────────────────────────────────────────────────────

    private List<Diary> searchDiariesByScan(Long userId,
                                            String question,
                                            String keyword,
                                            DateRange range,
                                            int limit) {
        List<Diary> candidates = range != null
                ? listDiariesInRange(userId, range, 120)
                : listRecentDiaries(userId, 120);
        if (candidates.isEmpty()) {
            return Collections.emptyList();
        }

        List<String> tokens = buildKeywordTokens(question, keyword);
        if (tokens.isEmpty()) {
            return candidates.stream().limit(limit).collect(Collectors.toList());
        }

        return candidates.stream()
                .map(diary -> new AbstractMap.SimpleEntry<>(diary, scoreDiary(diary, tokens)))
                .filter(entry -> entry.getValue() > 0)
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .limit(limit)
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());
    }

    private List<Diary> listDiariesInRange(Long userId, DateRange range, int limit) {
        try {
            LocalDate start = LocalDate.parse(range.start());
            LocalDate end = LocalDate.parse(range.end());
            return diaryMapper.selectList(
                    new LambdaQueryWrapper<Diary>()
                            .eq(Diary::getUserId, userId)
                            .isNull(Diary::getDeletedAt)
                            .ge(Diary::getDiaryDate, start)
                            .le(Diary::getDiaryDate, end)
                            .orderByDesc(Diary::getDiaryDate)
                            .orderByDesc(Diary::getId)
                            .last("LIMIT " + Math.max(1, limit))
            );
        } catch (Exception e) {
            log.warn("List diaries in inferred range failed", e);
            return Collections.emptyList();
        }
    }

    private List<Diary> listRecentDiaries(Long userId, int limit) {
        try {
            return diaryMapper.selectList(
                    new LambdaQueryWrapper<Diary>()
                            .eq(Diary::getUserId, userId)
                            .isNull(Diary::getDeletedAt)
                            .orderByDesc(Diary::getDiaryDate)
                            .orderByDesc(Diary::getId)
                            .last("LIMIT " + Math.max(1, limit))
            );
        } catch (Exception e) {
            log.warn("List recent diaries failed", e);
            return Collections.emptyList();
        }
    }

    private int scoreDiary(Diary diary, List<String> tokens) {
        String title = diary.getTitle() == null ? "" : diary.getTitle().toLowerCase(Locale.ROOT);
        String content = diary.getContent() == null ? "" : diary.getContent().toLowerCase(Locale.ROOT);

        int score = 0;
        for (String token : tokens) {
            if (!StringUtils.hasText(token) || token.length() < 2) {
                continue;
            }
            String normalized = token.toLowerCase(Locale.ROOT);
            if (title.contains(normalized)) {
                score += 3;
            }
            if (content.contains(normalized)) {
                score += 2;
            }
        }
        return score;
    }

    private List<String> buildKeywordTokens(String question, String keyword) {
        LinkedHashSet<String> tokens = new LinkedHashSet<>();

        if (StringUtils.hasText(keyword)) {
            Arrays.stream(keyword.split("\\s+"))
                    .map(String::trim)
                    .filter(token -> token.length() >= 2)
                    .forEach(tokens::add);
        }

        if (StringUtils.hasText(question)) {
            String cleaned = question
                    .replaceAll("[\\p{Punct}，。！？、；：‘’“”（）【】《》\\s]+", " ")
                    .trim();
            Arrays.stream(cleaned.split("\\s+"))
                    .map(String::trim)
                    .filter(token -> token.length() >= 2)
                    .forEach(tokens::add);
        }

        return new ArrayList<>(tokens);
    }

    private List<Diary> fetchDiariesByIds(Long userId, List<Long> diaryIds) {
        if (diaryIds == null || diaryIds.isEmpty()) {
            return Collections.emptyList();
        }
        List<Diary> diaries = diaryMapper.selectList(
                new LambdaQueryWrapper<Diary>()
                        .eq(Diary::getUserId, userId)
                        .isNull(Diary::getDeletedAt)
                        .in(Diary::getId, diaryIds)
        );
        if (diaries.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, Integer> indexMap = new HashMap<>();
        for (int i = 0; i < diaryIds.size(); i++) {
            indexMap.put(diaryIds.get(i), i);
        }
        diaries.sort(Comparator.comparingInt(item -> indexMap.getOrDefault(item.getId(), Integer.MAX_VALUE)));
        return diaries;
    }

    private String buildSnippet(String content, int maxLength) {
        if (!StringUtils.hasText(content)) {
            return "";
        }
        String clean = content.replaceAll("\\s+", " ").trim();
        if (clean.length() <= maxLength) {
            return clean;
        }
        return clean.substring(0, Math.max(1, maxLength)) + "...";
    }

    private double round3(double value) {
        return Math.round(value * 1000d) / 1000d;
    }

    private AiResult getCachedResult(Long userId, String type, String key) {
        try {
            LambdaQueryWrapper<AiResult> wrapper = new LambdaQueryWrapper<AiResult>()
                    .eq(AiResult::getUserId, userId)
                    .eq(AiResult::getType, type);
            if ("summary".equals(type)) {
                wrapper.eq(AiResult::getPeriodKey, key);
            } else {
                wrapper.eq(AiResult::getInputHash, key);
            }
            wrapper.and(w -> w.isNull(AiResult::getExpireAt)
                    .or().gt(AiResult::getExpireAt, LocalDateTime.now()));
            return aiResultMapper.selectOne(wrapper);
        } catch (Exception e) {
            return null;
        }
    }

    private void saveCachedResult(Long userId, String type, Long refId,
            String refType, String periodKey, String inputHash, String result) {
        try {
            AiResult aiResult = new AiResult();
            aiResult.setUserId(userId);
            aiResult.setType(type);
            aiResult.setRefId(refId);
            aiResult.setRefType(refType);
            aiResult.setPeriodKey(periodKey);
            aiResult.setInputHash(inputHash);
            aiResult.setResult(result);
            aiResultMapper.insert(aiResult);
        } catch (Exception e) {
            log.warn("AI结果缓存保存失败，不影响主流程: {}", e.getMessage());
        }
    }

    private LocalDate[] calcDateRange(String periodType, String periodKey) {
        return switch (periodType) {
            case "week" -> {
                String[] parts = periodKey.split("-W");
                int year = Integer.parseInt(parts[0]);
                int week = Integer.parseInt(parts[1]);
                LocalDate start = LocalDate.ofYearDay(year, 1)
                        .with(java.time.temporal.IsoFields.WEEK_OF_WEEK_BASED_YEAR, week)
                        .with(DayOfWeek.MONDAY);
                yield new LocalDate[]{start, start.plusDays(6)};
            }
            case "month" -> {
                YearMonth ym = YearMonth.parse(periodKey);
                yield new LocalDate[]{ym.atDay(1), ym.atEndOfMonth()};
            }
            case "year" -> {
                int year = Integer.parseInt(periodKey);
                yield new LocalDate[]{LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31)};
            }
            default -> new LocalDate[]{LocalDate.now().minusMonths(1), LocalDate.now()};
        };
    }

    private String md5(String input) {
        return DigestUtils.md5DigestAsHex(input.getBytes(StandardCharsets.UTF_8));
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "{}";
        }
    }

    private <T> T parseJson(String json, Class<T> clazz) {
        try {
            return objectMapper.readValue(json, clazz);
        } catch (Exception e) {
            return null;
        }
    }
}

