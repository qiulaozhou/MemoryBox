package com.memorybox.module.admin.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class AdminDiaryResponse {

    private Long id;

    private Long userId;

    private String userNickname;

    private String title;

    private String content;

    private LocalDate diaryDate;

    private String mood;

    private Integer wordCount;

    private Boolean isPrivate;

    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;
}
