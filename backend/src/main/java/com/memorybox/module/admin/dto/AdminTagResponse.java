package com.memorybox.module.admin.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AdminTagResponse {

    private Long id;

    private Long userId;

    private String userNickname;

    private String name;

    private String color;

    private String icon;

    private Integer sortOrder;

    private Boolean isPreset;

    private Integer diaryCount;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
