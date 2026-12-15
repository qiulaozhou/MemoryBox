package com.memorybox.module.user.controller;

import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.user.dto.UpdateAvatarRequest;
import com.memorybox.module.user.dto.UpdateSettingsRequest;
import com.memorybox.module.user.dto.UserProfileResponse;
import com.memorybox.module.user.dto.UserSettingsResponse;
import com.memorybox.module.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/user")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/profile")
    public Result<UserProfileResponse> getProfile() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(userService.getProfile(userId));
    }

    @GetMapping("/settings")
    public Result<UserSettingsResponse> getSettings() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(userService.getSettings(userId));
    }

    @PutMapping("/settings")
    public Result<String> updateSettings(@RequestBody UpdateSettingsRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        userService.updateSettings(userId, request);
        return Result.success("设置已更新");
    }

    @PutMapping("/avatar")
    public Result<String> updateAvatar(@Valid @RequestBody UpdateAvatarRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        userService.updateAvatar(userId, request.getAvatarUrl());
        return Result.success("头像已更新");
    }
}
