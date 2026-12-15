package com.memorybox.module.user.service;

import com.memorybox.module.user.dto.UpdateSettingsRequest;
import com.memorybox.module.user.dto.UserProfileResponse;
import com.memorybox.module.user.dto.UserSettingsResponse;

public interface UserService {

    /**
     * 获取用户信息
     */
    UserProfileResponse getProfile(Long userId);

    /**
     * 获取用户设置（不存在则返回默认值）
     */
    UserSettingsResponse getSettings(Long userId);

    /**
     * 更新用户设置（部分更新）
     */
    void updateSettings(Long userId, UpdateSettingsRequest request);

    /**
     * 更新头像
     */
    void updateAvatar(Long userId, String avatarUrl);
}
