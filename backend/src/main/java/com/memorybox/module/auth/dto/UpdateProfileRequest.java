package com.memorybox.module.auth.dto;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String nickname;
    private String avatarUrl;
    private String bio;
    private String gender; // secret/male/female
    private String birthday; // yyyy-MM-dd
    private String email;
    private String phone;
    private String oldPassword; // 修改密码时需要
    private String newPassword; // 修改密码时需要
    private Boolean privacyLock; // 是否启用隐私锁
    private String pin; // 设置或修改PIN码
}
