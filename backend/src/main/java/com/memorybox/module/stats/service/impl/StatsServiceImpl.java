package com.memorybox.module.stats.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.memorybox.common.util.DiaryCryptoUtil;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.mapper.DiaryMapper;
import com.memorybox.module.stats.dto.StatsInsightsResponse;
import com.memorybox.module.stats.dto.StatsOverviewResponse;
import com.memorybox.module.stats.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class StatsServiceImpl implements StatsService {

    private static final Pattern CHINESE_TOKEN = Pattern.compile("[\\p{IsHan}]{2,6}");
    private static final Pattern EN_TOKEN = Pattern.compile("[a-zA-Z]{3,20}");

    private static final Set<String> STOP_WORDS = Set.of(
            "\u4eca\u5929", "\u6628\u5929", "\u660e\u5929", "\u81ea\u5df1", "\u6211\u4eec", "\u4f60\u4eec", "\u4ed6\u4eec",
            "\u771f\u7684", "\u89c9\u5f97", "\u611f\u89c9", "\u5df2\u7ecf", "\u8fd8\u662f", "\u5c31\u662f", "\u7136\u540e",
            "\u56e0\u4e3a", "\u6240\u4ee5", "\u4f46\u662f", "\u800c\u4e14", "\u5982\u679c", "\u8fd9\u4e2a", "\u90a3\u4e2a",
            "\u4e00\u4e2a", "\u6ca1\u6709", "\u7279\u522b", "\u975e\u5e38", "\u6709\u70b9", "\u65f6\u5019", "\u4e8b\u60c5",
            "\u751f\u6d3b", "\u5de5\u4f5c", "\u5b66\u4e60", "\u65e5\u8bb0", "\u8bb0\u5f55", "\u5185\u5bb9",
            "memory", "diary", "today", "yesterday", "really", "thing", "things", "with", "from", "that", "this"
    );

    private final DiaryMapper diaryMapper;
    private final DiaryCryptoUtil diaryCryptoUtil;

    @Override
    public StatsOverviewResponse getOverview(Long userId) {
        StatsOverviewResponse response = new StatsOverviewResponse();

        Map<String, Object> summary = diaryMapper.selectStatsSummary(userId);
        Object totalDiariesObj = summary.getOrDefault("totalDiaries", summary.get("totaldiaries"));
        Object totalWordsObj = summary.getOrDefault("totalWords", summary.get("totalwords"));
        response.setTotalDiaries(totalDiariesObj == null ? 0 : ((Number) totalDiariesObj).intValue());
        response.setTotalWords(totalWordsObj == null ? 0 : ((Number) totalWordsObj).intValue());

        Long totalImages = diaryMapper.selectTotalImages(userId);
        response.setTotalImages(totalImages != null ? totalImages.intValue() : 0);

        List<LocalDate> dates = diaryMapper.selectAllDiaryDates(userId);
        response.setCurrentStreakDays(calcCurrentStreak(dates));
        response.setMaxStreakDays(calcMaxStreak(dates));

        if (!dates.isEmpty()) {
            response.setLastDiaryDate(dates.get(0).toString());
        }

        List<Map<String, Object>> moodList = diaryMapper.selectMoodDistribution(userId);
        Map<String, Long> moodMap = new LinkedHashMap<>();
        for (Map<String, Object> row : moodList) {
            String mood = (String) row.get("mood");
            Object cntObj = row.getOrDefault("cnt", row.get("CNT"));
            moodMap.put(mood, cntObj == null ? 0L : ((Number) cntObj).longValue());
        }
        response.setMoodDistribution(moodMap);

        List<Map<String, Object>> heatmapData = diaryMapper.selectDailyHeatmap(userId);
        Map<String, Integer> heatmapMap = new HashMap<>();
        for (Map<String, Object> row : heatmapData) {
            String date = String.valueOf(row.get("date"));
            Object countObj = row.getOrDefault("count", row.get("COUNT"));
            heatmapMap.put(date, countObj == null ? 0 : ((Number) countObj).intValue());
        }

        List<StatsOverviewResponse.HeatmapItem> heatmap = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int i = 363; i >= 0; i--) {
            String dateStr = today.minusDays(i).toString();
            heatmap.add(new StatsOverviewResponse.HeatmapItem(
                    dateStr,
                    heatmapMap.getOrDefault(dateStr, 0)
            ));
        }
        response.setWeeklyHeatmap(heatmap);

        return response;
    }

    @Override
    public StatsInsightsResponse getInsights(Long userId) {
        LocalDate today = LocalDate.now();
        LocalDate from180 = today.minusDays(179);

        List<Diary> recentDiaries = diaryMapper.selectList(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt)
                .ge(Diary::getDiaryDate, from180)
                .orderByAsc(Diary::getDiaryDate)
                .orderByAsc(Diary::getId));

        StatsInsightsResponse response = new StatsInsightsResponse();
        if (recentDiaries.isEmpty()) {
            response.setDominantMood(null);
            response.setActiveDays30(0);
            response.setMoodStabilityIndex(0d);
            response.setMoodVolatility(0d);
            response.setMoodTrend(Collections.emptyList());
            response.setHighSpot(null);
            response.setLowSpot(null);
            response.setTopKeywords(Collections.emptyList());
            response.setPeakDays(Collections.emptyList());
            return response;
        }

        LocalDate from30 = today.minusDays(29);
        LocalDate from90 = today.minusDays(89);

        List<Diary> diaries30 = recentDiaries.stream()
                .filter(item -> !item.getDiaryDate().isBefore(from30))
                .toList();
        List<Diary> diaries90 = recentDiaries.stream()
                .filter(item -> !item.getDiaryDate().isBefore(from90))
                .toList();

        Map<LocalDate, List<Diary>> byDate30 = diaries30.stream()
                .collect(Collectors.groupingBy(Diary::getDiaryDate, LinkedHashMap::new, Collectors.toList()));

        response.setActiveDays30(byDate30.size());
        response.setDominantMood(calcDominantMood(diaries30));

        List<StatsInsightsResponse.MoodTrendPoint> trend = buildMoodTrend(byDate30, from30, today);
        response.setMoodTrend(trend);
        response.setHighSpot(buildTrendSpot(byDate30, trend, true));
        response.setLowSpot(buildTrendSpot(byDate30, trend, false));

        List<Double> dayScores = trend.stream()
                .map(StatsInsightsResponse.MoodTrendPoint::getMoodScore)
                .filter(Objects::nonNull)
                .toList();
        double volatility = calcStdDev(dayScores);
        double stability = Math.max(0d, 1d - (volatility / 1.2d));
        response.setMoodVolatility(round3(volatility));
        response.setMoodStabilityIndex(round3(stability));

        response.setTopKeywords(extractTopKeywords(diaries90, userId));
        response.setPeakDays(buildPeakDays(diaries90));
        return response;
    }

    private String calcDominantMood(List<Diary> diaries) {
        Map<String, Long> dist = diaries.stream()
                .map(Diary::getMood)
                .filter(StringUtils::hasText)
                .collect(Collectors.groupingBy(item -> item, LinkedHashMap::new, Collectors.counting()));
        return dist.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);
    }

    private List<StatsInsightsResponse.MoodTrendPoint> buildMoodTrend(
            Map<LocalDate, List<Diary>> byDate,
            LocalDate start,
            LocalDate end
    ) {
        List<Double> scoreSeries = new ArrayList<>();
        List<StatsInsightsResponse.MoodTrendPoint> points = new ArrayList<>();

        for (LocalDate date = start; !date.isAfter(end); date = date.plusDays(1)) {
            List<Diary> diaries = byDate.getOrDefault(date, Collections.emptyList());
            List<Double> moodScores = diaries.stream()
                    .map(Diary::getMood)
                    .map(this::moodScore)
                    .filter(Objects::nonNull)
                    .toList();

            Double score = moodScores.isEmpty()
                    ? null
                    : moodScores.stream().mapToDouble(Double::doubleValue).average().orElse(0d);
            scoreSeries.add(score != null ? score : 0d);

            int begin = Math.max(0, scoreSeries.size() - 7);
            List<Double> window = scoreSeries.subList(begin, scoreSeries.size());
            double movingAvg = window.stream().mapToDouble(Double::doubleValue).average().orElse(0d);

            points.add(new StatsInsightsResponse.MoodTrendPoint(
                    date.toString(),
                    score != null ? round3(score) : null,
                    round3(movingAvg),
                    diaries.size()
            ));
        }

        return points;
    }

    private List<StatsInsightsResponse.KeywordInsight> extractTopKeywords(List<Diary> diaries, Long userId) {
        if (diaries.isEmpty()) {
            return Collections.emptyList();
        }

        Map<String, Integer> tf = new HashMap<>();
        Map<String, Integer> df = new HashMap<>();

        for (Diary diary : diaries) {
            String text = buildDiaryText(diary, userId);
            if (!StringUtils.hasText(text)) {
                continue;
            }

            List<String> tokens = tokenize(text);
            if (tokens.isEmpty()) {
                continue;
            }

            Set<String> seenInDoc = new HashSet<>();
            for (String token : tokens) {
                tf.merge(token, 1, Integer::sum);
                seenInDoc.add(token);
            }
            for (String token : seenInDoc) {
                df.merge(token, 1, Integer::sum);
            }
        }

        if (tf.isEmpty()) {
            return Collections.emptyList();
        }

        int totalDocs = Math.max(1, diaries.size());
        return tf.entrySet().stream()
                .map(entry -> {
                    String term = entry.getKey();
                    int freq = entry.getValue();
                    int docFreq = df.getOrDefault(term, 1);
                    double score = freq * (Math.log((totalDocs + 1d) / (docFreq + 1d)) + 1d);
                    return new StatsInsightsResponse.KeywordInsight(term, freq, round3(score));
                })
                .sorted((a, b) -> {
                    int scoreCompare = Double.compare(b.getScore(), a.getScore());
                    if (scoreCompare != 0) {
                        return scoreCompare;
                    }
                    return Integer.compare(b.getFrequency(), a.getFrequency());
                })
                .limit(8)
                .toList();
    }

    private List<StatsInsightsResponse.PeakDayInsight> buildPeakDays(List<Diary> diaries) {
        if (diaries.isEmpty()) {
            return Collections.emptyList();
        }

        Map<LocalDate, List<Diary>> grouped = diaries.stream()
                .collect(Collectors.groupingBy(Diary::getDiaryDate, LinkedHashMap::new, Collectors.toList()));

        return grouped.entrySet().stream()
                .map(entry -> {
                    LocalDate date = entry.getKey();
                    List<Diary> items = entry.getValue();
                    int words = items.stream()
                            .map(Diary::getWordCount)
                            .filter(Objects::nonNull)
                            .mapToInt(Integer::intValue)
                            .sum();

                    String summary = items.stream()
                            .map(Diary::getTitle)
                            .filter(StringUtils::hasText)
                            .findFirst()
                            .orElse("\u8bb0\u5f55\u5bc6\u96c6\u65e5");

                    Long diaryId = items.stream()
                            .max(Comparator.comparingInt(item -> item.getWordCount() == null ? 0 : item.getWordCount()))
                            .map(Diary::getId)
                            .orElse(null);

                    return new StatsInsightsResponse.PeakDayInsight(
                            date.toString(),
                            items.size(),
                            words,
                            summary,
                            diaryId
                    );
                })
                .sorted((a, b) -> {
                    int wordsCompare = Integer.compare(b.getWordCount(), a.getWordCount());
                    if (wordsCompare != 0) {
                        return wordsCompare;
                    }
                    int countCompare = Integer.compare(b.getDiaryCount(), a.getDiaryCount());
                    if (countCompare != 0) {
                        return countCompare;
                    }
                    return b.getDate().compareTo(a.getDate());
                })
                .limit(3)
                .toList();
    }

    private StatsInsightsResponse.TrendSpot buildTrendSpot(
            Map<LocalDate, List<Diary>> byDate,
            List<StatsInsightsResponse.MoodTrendPoint> trend,
            boolean high
    ) {
        if (trend == null || trend.isEmpty()) {
            return null;
        }

        Comparator<StatsInsightsResponse.MoodTrendPoint> comparator =
                Comparator.comparing(StatsInsightsResponse.MoodTrendPoint::getMoodScore);

        Stream<StatsInsightsResponse.MoodTrendPoint> candidateStream = trend.stream()
                .filter(item -> item.getMoodScore() != null)
                .filter(item -> item.getDiaryCount() != null && item.getDiaryCount() > 0)
                .filter(item -> byDate.containsKey(LocalDate.parse(item.getDate())))
                .filter(item -> !byDate.getOrDefault(LocalDate.parse(item.getDate()), Collections.emptyList()).isEmpty());

        Optional<StatsInsightsResponse.MoodTrendPoint> optional = high
                ? candidateStream.max(comparator)
                : candidateStream.min(comparator);

        if (optional.isEmpty()) {
            return null;
        }

        StatsInsightsResponse.MoodTrendPoint point = optional.get();
        LocalDate date = LocalDate.parse(point.getDate());
        List<Diary> diaries = byDate.getOrDefault(date, Collections.emptyList());
        Diary representative = diaries.stream()
                .max(Comparator.comparingInt(item -> item.getWordCount() == null ? 0 : item.getWordCount()))
                .orElse(null);

        return new StatsInsightsResponse.TrendSpot(
                point.getDate(),
                point.getMoodScore(),
                representative != null ? representative.getId() : null,
                representative != null && StringUtils.hasText(representative.getTitle())
                        ? representative.getTitle()
                        : "\u5f53\u65e5\u8bb0\u5f55"
        );
    }

    private List<String> tokenize(String text) {
        if (!StringUtils.hasText(text)) {
            return Collections.emptyList();
        }

        String normalized = text.toLowerCase(Locale.ROOT)
                .replace('\r', ' ')
                .replace('\n', ' ');

        List<String> terms = new ArrayList<>();

        Matcher zhMatcher = CHINESE_TOKEN.matcher(normalized);
        while (zhMatcher.find()) {
            String term = zhMatcher.group().trim();
            if (term.length() < 2 || STOP_WORDS.contains(term)) {
                continue;
            }
            terms.add(term);
        }

        Matcher enMatcher = EN_TOKEN.matcher(normalized);
        while (enMatcher.find()) {
            String term = enMatcher.group().trim();
            if (STOP_WORDS.contains(term)) {
                continue;
            }
            terms.add(term);
        }

        return terms;
    }

    private String buildDiaryText(Diary diary, Long userId) {
        StringBuilder builder = new StringBuilder();
        if (StringUtils.hasText(diary.getTitle())) {
            builder.append(diary.getTitle()).append(' ');
        }

        if (Boolean.TRUE.equals(diary.getIsEncrypted())) {
            try {
                String plain = diaryCryptoUtil.decrypt(userId, diary.getContentEncrypted());
                if (StringUtils.hasText(plain)) {
                    builder.append(plain);
                }
            } catch (Exception ignored) {
                // ignore per-item decrypt errors
            }
        } else if (StringUtils.hasText(diary.getContent())) {
            builder.append(diary.getContent());
        }

        return builder.toString().trim();
    }

    private Double moodScore(String mood) {
        if (!StringUtils.hasText(mood)) {
            return null;
        }
        return switch (mood.toLowerCase(Locale.ROOT)) {
            case "bliss" -> 0.95;
            case "happy" -> 0.85;
            case "moved" -> 0.75;
            case "calm" -> 0.45;
            case "excited" -> 0.35;
            case "thinking" -> 0.1;
            case "tired" -> -0.25;
            case "annoyed" -> -0.55;
            case "anxious" -> -0.75;
            case "sad" -> -0.95;
            default -> 0d;
        };
    }

    private double calcStdDev(List<Double> values) {
        if (values == null || values.isEmpty()) {
            return 0d;
        }
        double avg = values.stream().mapToDouble(Double::doubleValue).average().orElse(0d);
        double variance = values.stream()
                .mapToDouble(value -> (value - avg) * (value - avg))
                .average()
                .orElse(0d);
        return Math.sqrt(variance);
    }

    private int calcCurrentStreak(List<LocalDate> dates) {
        if (dates == null || dates.isEmpty()) {
            return 0;
        }

        Set<LocalDate> dateSet = new HashSet<>(dates);
        LocalDate check = LocalDate.now();

        if (!dateSet.contains(check)) {
            check = check.minusDays(1);
        }
        if (!dateSet.contains(check)) {
            return 0;
        }

        int streak = 0;
        while (dateSet.contains(check)) {
            streak++;
            check = check.minusDays(1);
        }
        return streak;
    }

    private int calcMaxStreak(List<LocalDate> dates) {
        if (dates == null || dates.isEmpty()) {
            return 0;
        }

        List<LocalDate> sorted = dates.stream()
                .distinct()
                .sorted()
                .collect(Collectors.toList());

        int max = 1;
        int current = 1;
        for (int i = 1; i < sorted.size(); i++) {
            if (sorted.get(i).equals(sorted.get(i - 1).plusDays(1))) {
                current++;
                max = Math.max(max, current);
            } else {
                current = 1;
            }
        }
        return max;
    }

    private double round3(double value) {
        return Math.round(value * 1000d) / 1000d;
    }
}