package com.memorybox.module.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EmotionRequest {

    @NotBlank(message = "内容不能为空")
    private String content;
}
