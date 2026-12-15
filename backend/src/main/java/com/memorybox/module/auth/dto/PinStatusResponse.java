package com.memorybox.module.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * PIN 码状态响应
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class PinStatusResponse {
    /**
     * 是否设置了 PIN 码
     */
    private Boolean hasPin;
    
    /**
     * 是否启用隐私锁
     */
    private Boolean privacyLock;
}
