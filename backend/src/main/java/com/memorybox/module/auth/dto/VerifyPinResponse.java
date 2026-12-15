package com.memorybox.module.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class VerifyPinResponse {
    private Boolean verified;
    private String message;
}
