package com.memorybox.module.diary.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class DiaryListRequest {

    private Integer page = 1;

    private Integer size = 20;

    private LocalDate startDate;

    private LocalDate endDate;

    private String mood;

    private Long tagId;

    private Boolean isFavorited;

    private String keyword;

    private String orderBy = "diary_date";

    private String orderDir = "desc";
}
