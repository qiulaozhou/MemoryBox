package com.memorybox.module.search.dto;

import lombok.Data;

import java.util.List;

@Data
public class SearchRequest {

    private String keyword;

    private List<Long> tagIds;

    private String mood;

    private String startDate;

    private String endDate;

    private Boolean isFavorited;

    private int page = 1;

    private int size = 20;
}
