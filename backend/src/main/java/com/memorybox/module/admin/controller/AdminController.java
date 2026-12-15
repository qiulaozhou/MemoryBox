package com.memorybox.module.admin.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.common.result.Result;
import com.memorybox.module.admin.dto.*;
import com.memorybox.module.admin.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats/overview")
    public Result<AdminOverviewResponse> getOverview() {
        return Result.success(adminService.getOverview());
    }

    @GetMapping("/users")
    public Result<IPage<AdminUserResponse>> getUsers(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String role
    ) {
        return Result.success(adminService.getUserPage(page, size, keyword, status, role));
    }

    @GetMapping("/users/{id}")
    public Result<AdminUserResponse> getUserById(@PathVariable Long id) {
        return Result.success(adminService.getUserById(id));
    }

    @PostMapping("/users/{id}/ban")
    public Result<String> banUser(@PathVariable Long id) {
        adminService.banUser(id);
        return Result.success("用户已封禁");
    }

    @PostMapping("/users/{id}/unban")
    public Result<String> unbanUser(@PathVariable Long id) {
        adminService.unbanUser(id);
        return Result.success("用户已解封");
    }

    @PostMapping("/users/{id}/reset-password")
    public Result<AdminResetPasswordResponse> resetPassword(@PathVariable Long id) {
        return Result.success(adminService.resetPassword(id));
    }

    @GetMapping("/diaries")
    public Result<IPage<AdminDiaryResponse>> getDiaries(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String mood,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        return Result.success(adminService.getDiaryPage(
                page, size, keyword, userId, mood, startDate, endDate
        ));
    }

    @GetMapping("/diaries/{id}")
    public Result<AdminDiaryResponse> getDiaryById(@PathVariable Long id) {
        return Result.success(adminService.getDiaryById(id));
    }

    @DeleteMapping("/diaries/{id}")
    public Result<String> deleteDiary(@PathVariable Long id) {
        adminService.deleteDiary(id);
        return Result.success("日记已删除");
    }

    @GetMapping("/tags")
    public Result<IPage<AdminTagResponse>> getTags(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) Boolean isPreset
    ) {
        return Result.success(adminService.getTagPage(page, size, keyword, userId, isPreset));
    }

    @PostMapping("/tags")
    public Result<AdminTagResponse> createTag(@Valid @RequestBody AdminCreateTagRequest request) {
        return Result.success(adminService.createTag(request));
    }

    @PutMapping("/tags/{id}")
    public Result<AdminTagResponse> updateTag(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateTagRequest request
    ) {
        return Result.success(adminService.updateTag(id, request));
    }

    @DeleteMapping("/tags/{id}")
    public Result<String> deleteTag(@PathVariable Long id) {
        adminService.deleteTag(id);
        return Result.success("标签已删除");
    }

    @GetMapping("/ai/stats")
    public Result<AdminAiStatsResponse> getAiStats(
            @RequestParam(defaultValue = "month") String period
    ) {
        return Result.success(adminService.getAiStats(period));
    }

    @GetMapping("/logs")
    public Result<IPage<AdminLogResponse>> getLogs(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        return Result.success(adminService.getLogPage(page, size, type, startDate, endDate));
    }

    @GetMapping("/system/settings")
    public Result<AdminSystemSettingsResponse> getSystemSettings() {
        return Result.success(adminService.getSystemSettings());
    }

    @PutMapping("/system/settings")
    public Result<AdminSystemSettingsResponse> updateSystemSettings(
            @RequestBody AdminSystemSettingsRequest request
    ) {
        return Result.success(adminService.updateSystemSettings(request), "设置已更新");
    }
}
