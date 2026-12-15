package com.memorybox.module.diary.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class OnThisDayReminderRecordResponse {

    private LocalDate remindDate;

    private Integer diaryCount;

    private LocalDateTime pushedAt;
}

