package com.memorybox.module.admin.dto;

import lombok.Data;

import java.util.Map;

@Data
public class AdminAiStatsResponse {

    private Long totalCalls;

    private Long totalTokensUsed;

    private Map<String, Long> typeDistribution;

    private String periodType;
}
