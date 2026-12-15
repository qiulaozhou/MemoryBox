package com.memorybox.module.admin.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AdminUserResponse {

    private Long id;

    private String nickname;

    private String email;

    private String phone;

    private String avatarUrl;

    private Integer status;

    private String role;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
