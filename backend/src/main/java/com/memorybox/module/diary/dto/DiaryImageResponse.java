package com.memorybox.module.diary.dto;

import lombok.Data;

@Data
public class DiaryImageResponse {

    private Long id;

    private String url;

    private String thumbnailUrl;

    private String originalName;

    private Integer fileSize;

    private Integer width;

    private Integer height;

    private Integer sortOrder;
}
