package com.memorybox.module.ai.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("ai_results")
public class AiResult {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String type;

    private Long refId;

    private String refType;

    private String periodKey;

    private String inputHash;

    private String result;

    private String model;

    private Integer tokensUsed;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    private LocalDateTime expireAt;
}
