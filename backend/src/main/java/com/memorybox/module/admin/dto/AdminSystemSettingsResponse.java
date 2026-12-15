package com.memorybox.module.admin.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AdminSystemSettingsResponse {

    private Long id;

    private String aiBaseUrl;

    private String aiModel;

    private String uploadPath;

    private Integer uploadMaxFileSizeMb;

    private Boolean allowRegister;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
