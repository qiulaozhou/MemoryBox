package com.memorybox.module.diary.dto;

import lombok.Data;

@Data
public class TagResponse {

    private Long id;

    private String name;

    private String color;

    private String icon;

    private Integer sortOrder;

    private Boolean isPreset;

    private Integer diaryCount;
}
