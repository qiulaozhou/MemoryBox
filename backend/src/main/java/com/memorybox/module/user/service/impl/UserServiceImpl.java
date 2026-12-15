package com.memorybox.module.user.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.memorybox.common.exception.BusinessException;
import com.memorybox.module.auth.entity.User;
import com.memorybox.module.auth.mapper.UserMapper;
import com.memorybox.module.user.dto.UpdateSettingsRequest;
import com.memorybox.module.user.dto.UserProfileResponse;
import com.memorybox.module.user.dto.UserSettingsResponse;
import com.memorybox.module.user.entity.UserSettings;
import com.memorybox.module.user.mapper.UserSettingsMapper;
import com.memorybox.module.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserMapper userMapper;
    private final UserSettingsMapper userSettingsMapper;

    @Override
    public UserProfileResponse getProfile(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        UserProfileResponse response = new UserProfileResponse();
        BeanUtils.copyProperties(user, response);
        return response;
    }

    @Override
    public UserSettingsResponse getSettings(Long userId) {
        UserSettings settings = userSettingsMapper.selectOne(
                new LambdaQueryWrapper<UserSettings>()
                        .eq(UserSettings::getUserId, userId)
        );

        if (settings == null) {
            settings = createDefaultSettings(userId);
            userSettingsMapper.insert(settings);
        }

        UserSettingsResponse response = new UserSettingsResponse();
        BeanUtils.copyProperties(settings, response);
        return response;
    }

    @Override
    @Transactional
    public void updateSettings(Long userId, UpdateSettingsRequest request) {
        UserSettings settings = userSettingsMapper.selectOne(
                new LambdaQueryWrapper<UserSettings>()
                        .eq(UserSettings::getUserId, userId)
        );

        if (settings == null) {
            settings = createDefaultSettings(userId);
            userSettingsMapper.insert(settings);
        }

        if (request.getNotifyOnThisDay() != null) {
            settings.setNotifyOnThisDay(request.getNotifyOnThisDay());
        }
        if (request.getNotifyWriteReminder() != null) {
            settings.setNotifyWriteReminder(request.getNotifyWriteReminder());
        }
        if (request.getRemindTime() != null) {
            settings.setRemindTime(request.getRemindTime());
        }
        if (request.getDefaultPrivate() != null) {
            settings.setDefaultPrivate(request.getDefaultPrivate());
        }
        if (request.getEncryptContent() != null) {
            settings.setEncryptContent(request.getEncryptContent());
        }
        if (request.getTheme() != null) {
            settings.setTheme(request.getTheme());
        }
        if (request.getLanguage() != null) {
            settings.setLanguage(request.getLanguage());
        }
        if (request.getAiPolishStyle() != null) {
            settings.setAiPolishStyle(request.getAiPolishStyle());
        }
        if (request.getAiPolishLevel() != null) {
            settings.setAiPolishLevel(request.getAiPolishLevel());
        }
        if (request.getAiEmotionAuto() != null) {
            settings.setAiEmotionAuto(request.getAiEmotionAuto());
        }
        if (request.getAiTagSuggest() != null) {
            settings.setAiTagSuggest(request.getAiTagSuggest());
        }

        userSettingsMapper.updateById(settings);
    }

    @Override
    @Transactional
    public void updateAvatar(Long userId, String avatarUrl) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        user.setAvatarUrl(avatarUrl);
        userMapper.updateById(user);
    }

    private UserSettings createDefaultSettings(Long userId) {
        UserSettings settings = new UserSettings();
        settings.setUserId(userId);
        settings.setNotifyOnThisDay(true);
        settings.setNotifyWriteReminder(false);
        settings.setRemindTime("21:00:00");
        settings.setDefaultPrivate(true);
        settings.setEncryptContent(false);
        settings.setTheme("warm");
        settings.setLanguage("zh-CN");
        settings.setAiPolishStyle("literary");
        settings.setAiPolishLevel("moderate");
        settings.setAiEmotionAuto(true);
        settings.setAiTagSuggest(true);
        return settings;
    }
}
