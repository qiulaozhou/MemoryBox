package com.memorybox.module.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgotPasswordRequest {
    @NotBlank(message = "账号不能为空")
    private String account; // 邮箱或手机号
}
