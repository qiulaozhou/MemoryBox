package com.memorybox.module.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class SummaryRequest {

    @NotBlank(message = "周期类型不能为空")
    private String periodType;

    @NotBlank(message = "周期标识不能为空")
    private String periodKey;

    private Boolean forceRegenerate = false;
}
