package com.memorybox.module.ai.dto;

import lombok.Data;

import java.util.List;

@Data
public class TagSuggestResponse {

    private List<String> recommended;

    private List<String> newSuggestions;
}
