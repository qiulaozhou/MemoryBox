package com.memorybox.module.stats.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class StatsOverviewResponse {

    private Integer totalDiaries;

    private Integer totalWords;

    private Integer totalImages;

    private Integer currentStreakDays;

    private Integer maxStreakDays;

    private String lastDiaryDate;

    private Map<String, Long> moodDistribution;

    private List<HeatmapItem> weeklyHeatmap;

    @Data
    @AllArgsConstructor
    public static class HeatmapItem {
        private String date;
        private Integer count;
    }
}
