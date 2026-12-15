package com.memorybox.module.auth.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class LoginSessionResponse {
    private Long id;
    private String deviceName;
    private String deviceType;
    private String ipAddress;
    private String userAgent;
    private LocalDateTime createdAt;
    private LocalDateTime lastUsedAt;
    private LocalDateTime expireAt;
}
