package com.memorybox.module.diary.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.common.result.CursorPageResponse;
import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.diary.dto.*;
import com.memorybox.module.diary.service.DiaryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/diaries")
@RequiredArgsConstructor
public class DiaryController {

    private final DiaryService diaryService;

    @PostMapping
    public Result<DiaryResponse> createDiary(@Valid @RequestBody CreateDiaryRequest request) {
        Long userId = SecurityUtil.getCurrentUserId();
        DiaryResponse diary = diaryService.createDiary(userId, request);
        return Result.success(diary);
    }

    @GetMapping("/{id}")
    public Result<DiaryResponse> getDiaryById(@PathVariable Long id) {
        Long userId = SecurityUtil.getCurrentUserId();
        DiaryResponse diary = diaryService.getDiaryById(userId, id);
        return Result.success(diary);
    }

    @GetMapping
    public Result<IPage<DiaryResponse>> getDiaryList(@ModelAttribute DiaryListRequest request) {
        Long userId = SecurityUtil.getCurrentUserId();
        IPage<DiaryResponse> diaryPage = diaryService.getDiaryList(userId, request);
        return Result.success(diaryPage);
    }

    @PutMapping("/{id}")
    public Result<DiaryResponse> updateDiary(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDiaryRequest request) {
        Long userId = SecurityUtil.getCurrentUserId();
        DiaryResponse diary = diaryService.updateDiary(userId, id, request);
        return Result.success(diary);
    }

    @DeleteMapping("/{id}")
    public Result<String> deleteDiary(@PathVariable Long id) {
        Long userId = SecurityUtil.getCurrentUserId();
        diaryService.deleteDiary(userId, id);
        return Result.success("删除成功");
    }

    @DeleteMapping("/{id}/permanent")
    public Result<String> permanentlyDeleteDiary(@PathVariable Long id) {
        Long userId = SecurityUtil.getCurrentUserId();
        diaryService.permanentlyDeleteDiary(userId, id);
        return Result.success("永久删除成功");
    }

    @PostMapping("/{id}/favorite")
    public Result<String> toggleFavorite(@PathVariable Long id) {
        Long userId = SecurityUtil.getCurrentUserId();
        diaryService.toggleFavorite(userId, id);
        return Result.success("收藏状态已切换");
    }

    @GetMapping("/timeline")
    public Result<CursorPageResponse<DiaryResponse>> getTimeline(
            @RequestParam(required = false) String cursorDate,
            @RequestParam(required = false) Long cursorId,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(diaryService.getTimeline(userId, cursorDate, cursorId, size));
    }

    @GetMapping("/on-this-day")
    public Result<List<DiaryResponse>> getOnThisDay(
            @RequestParam int month,
            @RequestParam int day) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(diaryService.getOnThisDay(userId, month, day));
    }

    @GetMapping("/on-this-day/reminder-status")
    public Result<OnThisDayReminderStatusResponse> getOnThisDayReminderStatus() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(diaryService.getOnThisDayReminderStatus(userId));
    }

    @GetMapping("/on-this-day/reminders")
    public Result<List<OnThisDayReminderRecordResponse>> listOnThisDayReminders(
            @RequestParam(defaultValue = "30") int size
    ) {
        Long userId = SecurityUtil.requireCurrentUserId();
        int finalSize = Math.max(1, Math.min(size, 120));
        return Result.success(diaryService.listOnThisDayReminderRecords(userId, finalSize));
    }

    @GetMapping("/trash")
    public Result<IPage<DiaryResponse>> getTrashList(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(diaryService.getTrashList(userId, page, size));
    }

    @GetMapping("/favorites")
    public Result<IPage<DiaryResponse>> getFavoriteList(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(diaryService.getFavoriteList(userId, page, size));
    }

    @PostMapping("/{id}/restore")
    public Result<String> restoreDiary(@PathVariable Long id) {
        Long userId = SecurityUtil.requireCurrentUserId();
        diaryService.restoreDiary(userId, id);
        return Result.success("恢复成功");
    }
}
