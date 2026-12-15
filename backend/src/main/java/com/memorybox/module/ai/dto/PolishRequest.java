package com.memorybox.module.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PolishRequest {

    @NotBlank(message = "内容不能为空")
    private String content;

    private String style = "literary";

    private String level = "moderate";
}
