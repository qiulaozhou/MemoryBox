package com.memorybox.module.stats.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
public class StatsInsightsResponse {

    private String dominantMood;

    private Integer activeDays30;

    private Double moodStabilityIndex;

    private Double moodVolatility;

    private List<MoodTrendPoint> moodTrend;

    private TrendSpot highSpot;

    private TrendSpot lowSpot;

    private List<KeywordInsight> topKeywords;

    private List<PeakDayInsight> peakDays;

    @Data
    @AllArgsConstructor
    public static class MoodTrendPoint {
        private String date;
        private Double moodScore;
        private Double movingAvg7;
        private Integer diaryCount;
    }

    @Data
    @AllArgsConstructor
    public static class KeywordInsight {
        private String keyword;
        private Integer frequency;
        private Double score;
    }

    @Data
    @AllArgsConstructor
    public static class PeakDayInsight {
        private String date;
        private Integer diaryCount;
        private Integer wordCount;
        private String summary;
        private Long diaryId;
    }

    @Data
    @AllArgsConstructor
    public static class TrendSpot {
        private String date;
        private Double moodScore;
        private Long diaryId;
        private String title;
    }
}
