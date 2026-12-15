package com.memorybox.module.user.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class UserProfileResponse {

    private Long id;

    private String email;

    private String phone;

    private String nickname;

    private String avatarUrl;

    private String bio;

    private String gender;

    private LocalDate birthday;

    private Boolean privacyLock;

    private String role;

    private LocalDateTime createdAt;
}
