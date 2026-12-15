package com.memorybox.module.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class ChatResponse {

    private String answer;

    private List<RelatedDiary> relatedDiaries;

    private String retrievalMode;

    private Integer retrievedChunks;

    @Data
    @AllArgsConstructor
    public static class RelatedDiary {
        private Long id;
        private String title;
        private String diaryDate;
        private String mood;
        private String snippet;
        private Double score;
        private String source;
    }
}
