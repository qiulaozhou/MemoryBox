package com.memorybox.module.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AdminResetPasswordResponse {

    private Long userId;

    private String temporaryPassword;
}
