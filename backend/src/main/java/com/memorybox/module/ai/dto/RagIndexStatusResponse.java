package com.memorybox.module.ai.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class RagIndexStatusResponse {

    private Long totalDiaries;

    private Long indexedDiaries;

    private Long unindexedDiaries;

    private Long totalChunks;

    private Double coverageRate;

    private Integer vectorDimension;

    private String embeddingModel;

    private LocalDateTime lastIndexedAt;
}
