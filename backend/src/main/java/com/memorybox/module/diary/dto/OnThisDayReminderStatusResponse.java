package com.memorybox.module.diary.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class OnThisDayReminderStatusResponse {

    private Boolean notifyEnabled;

    private Boolean pushedToday;

    private Integer diaryCount;

    private LocalDateTime pushedAt;
}

