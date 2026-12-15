package com.memorybox.module.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class AdminLogResponse {

    private LocalDateTime time;

    private String operator;

    private String action;

    private String target;

    private String ip;
}
