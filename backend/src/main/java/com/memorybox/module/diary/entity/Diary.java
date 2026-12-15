package com.memorybox.module.diary.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("diaries")
public class Diary {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String title;

    private String content;

    private String contentEncrypted;

    private Boolean isEncrypted;

    private LocalDate diaryDate;

    private String mood;

    private String weather;

    private String locationCity;

    private BigDecimal locationLat;

    private BigDecimal locationLng;

    private Integer wordCount;

    private Boolean isPrivate;

    private Boolean isFavorited;

    private LocalDateTime deletedAt;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
