package com.memorybox.module.admin.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.module.admin.dto.*;

public interface AdminService {

    AdminOverviewResponse getOverview();

    IPage<AdminUserResponse> getUserPage(int page, int size, String keyword, Integer status, String role);

    AdminUserResponse getUserById(Long userId);

    void banUser(Long userId);

    void unbanUser(Long userId);

    AdminResetPasswordResponse resetPassword(Long userId);

    IPage<AdminDiaryResponse> getDiaryPage(
            int page,
            int size,
            String keyword,
            Long userId,
            String mood,
            String startDate,
            String endDate
    );

    AdminDiaryResponse getDiaryById(Long diaryId);

    void deleteDiary(Long diaryId);

    IPage<AdminTagResponse> getTagPage(int page, int size, String keyword, Long userId, Boolean isPreset);

    AdminTagResponse createTag(AdminCreateTagRequest request);

    AdminTagResponse updateTag(Long tagId, AdminUpdateTagRequest request);

    void deleteTag(Long tagId);

    AdminAiStatsResponse getAiStats(String period);

    IPage<AdminLogResponse> getLogPage(int page, int size, String type, String startDate, String endDate);

    AdminSystemSettingsResponse getSystemSettings();

    AdminSystemSettingsResponse updateSystemSettings(AdminSystemSettingsRequest request);
}
