package com.memorybox.module.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class VerifyPinRequest {
    @NotBlank(message = "PIN码不能为空")
    @Pattern(regexp = "^\\d{4,6}$", message = "PIN码必须为4-6位数字")
    private String pin;
}
