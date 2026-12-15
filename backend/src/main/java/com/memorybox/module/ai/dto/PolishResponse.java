package com.memorybox.module.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class PolishResponse {

    private String original;

    private String polished;
}
