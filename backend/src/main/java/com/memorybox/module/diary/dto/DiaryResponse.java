package com.memorybox.module.diary.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class DiaryResponse {

    private Long id;

    private String title;

    private String content;

    private LocalDate diaryDate;

    private String mood;

    private String weather;

    private String locationCity;

    private BigDecimal locationLat;

    private BigDecimal locationLng;

    private Integer wordCount;

    private Boolean isPrivate;

    private Boolean isFavorited;

    private Boolean isEncrypted;

    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private List<DiaryImageResponse> images;

    private List<TagResponse> tags;
}
