package com.memorybox.module.auth.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("sms_verification_codes")
public class SmsVerificationCode {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String phone;

    private String scene;

    private String code;

    private Boolean used;

    /** 校验失败次数，达到上限后该验证码作废 */
    private Integer failCount;

    private LocalDateTime expireAt;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
