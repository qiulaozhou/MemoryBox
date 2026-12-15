package com.memorybox.module.ai.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class DiaryInsightResponse {

    private String summary;

    private List<String> keywords = new ArrayList<>();
}
