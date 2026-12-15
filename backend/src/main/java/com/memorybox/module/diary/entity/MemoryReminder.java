package com.memorybox.module.diary.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("memory_reminders")
public class MemoryReminder {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private LocalDate remindDate;

    private Integer diaryCount;

    private LocalDateTime pushedAt;
}

