package com.memorybox.module.admin.dto;

import lombok.Data;

@Data
public class AdminSystemSettingsRequest {

    private String aiBaseUrl;

    private String aiModel;

    private String uploadPath;

    private Integer uploadMaxFileSizeMb;

    private Boolean allowRegister;
}
