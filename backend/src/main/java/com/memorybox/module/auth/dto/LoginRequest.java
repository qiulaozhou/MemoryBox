package com.memorybox.module.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {

    /** 邮箱或手机号 */
    @NotBlank(message = "账号不能为空")
    private String account;

    @NotBlank(message = "密码不能为空")
    private String password;

    /** 设备信息，用于refresh_tokens记录 */
    private String deviceType;   // mobile / web
    private String deviceName;   // 如 iPhone 15 / Chrome-Windows
}