package com.memorybox.module.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class DiaryInsightRequest {

    @NotBlank(message = "内容不能为空")
    private String content;

    private List<String> existingTags = new ArrayList<>();
}
