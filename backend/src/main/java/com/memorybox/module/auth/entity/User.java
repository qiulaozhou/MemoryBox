package com.memorybox.module.auth.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("users")
public class User {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String email;

    private String phone;

    private String passwordHash;

    private String nickname;

    private String avatarUrl;

    private String bio;

    private String gender;

    private LocalDate birthday;

    private Boolean privacyLock;

    private String pinHash;

    private Integer status;

    /**
     * 用户角色：USER / ADMIN
     */
    private String role;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
