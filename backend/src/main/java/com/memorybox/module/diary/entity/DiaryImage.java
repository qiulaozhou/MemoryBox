package com.memorybox.module.diary.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("diary_images")
public class DiaryImage {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long diaryId;

    private Long userId;

    private String url;

    private String thumbnailUrl;

    private String originalName;

    private Integer fileSize;

    private Integer width;

    private Integer height;

    private Integer sortOrder;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
