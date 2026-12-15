package com.memorybox.module.ai.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("ai_diary_embeddings")
public class DiaryEmbeddingChunk {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private Long diaryId;

    private Integer chunkIndex;

    private String title;

    private LocalDate diaryDate;

    private String mood;

    private String snippet;

    private String chunkText;

    private String embeddingJson;

    private Integer embeddingDim;

    private String model;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
