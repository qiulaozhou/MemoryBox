package com.memorybox.module.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class SummaryResponse {

    private String narrative;

    private List<KeyEvent> keyEvents;

    private Map<String, Integer> moodDistribution;

    private Integer totalCount;

    private String periodKey;

    @Data
    @AllArgsConstructor
    public static class KeyEvent {
        private String date;
        private String title;
        private String mood;
        private Long diaryId;
    }
}
