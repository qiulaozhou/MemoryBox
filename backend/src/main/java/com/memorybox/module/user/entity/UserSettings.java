package com.memorybox.module.user.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("user_settings")
public class UserSettings {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private Boolean notifyOnThisDay;

    private Boolean notifyWriteReminder;

    private String remindTime;

    private Boolean defaultPrivate;

    private Boolean encryptContent;

    private String theme;

    private String language;

    private String aiPolishStyle;

    private String aiPolishLevel;

    private Boolean aiEmotionAuto;

    private Boolean aiTagSuggest;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
