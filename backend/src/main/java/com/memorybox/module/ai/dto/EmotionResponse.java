package com.memorybox.module.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class EmotionResponse {

    private String mood;

    private Double confidence;
}
