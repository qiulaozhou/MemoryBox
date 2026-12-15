package com.memorybox.module.diary.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.memorybox.common.result.CursorPageResponse;
import com.memorybox.module.diary.dto.*;

import java.util.List;

public interface DiaryService {

    /**
     * 创建日记
     */
    DiaryResponse createDiary(Long userId, CreateDiaryRequest request);

    /**
     * 获取日记详情
     */
    DiaryResponse getDiaryById(Long userId, Long diaryId);

    /**
     * 分页查询日记列表
     */
    IPage<DiaryResponse> getDiaryList(Long userId, DiaryListRequest request);

    /**
     * 更新日记
     */
    DiaryResponse updateDiary(Long userId, Long diaryId, UpdateDiaryRequest request);

    /**
     * 删除日记（软删除）
     */
    void deleteDiary(Long userId, Long diaryId);

    /**
     * 彻底删除日记
     */
    void permanentlyDeleteDiary(Long userId, Long diaryId);

    /**
     * 切换收藏状态
     */
    void toggleFavorite(Long userId, Long diaryId);

    /**
     * 时间轴游标分页
     */
    CursorPageResponse<DiaryResponse> getTimeline(Long userId, String cursorDate, Long cursorId, int size);

    /**
     * 那年今日
     */
    List<DiaryResponse> getOnThisDay(Long userId, int month, int day);

    /**
     * 那年今日推送记录状态
     */
    OnThisDayReminderStatusResponse getOnThisDayReminderStatus(Long userId);

    /**
     * 那年今日推送记录历史
     */
    List<OnThisDayReminderRecordResponse> listOnThisDayReminderRecords(Long userId, int size);

    /**
     * 回收站列表
     */
    IPage<DiaryResponse> getTrashList(Long userId, int page, int size);

    /**
     * 收藏列表
     */
    IPage<DiaryResponse> getFavoriteList(Long userId, int page, int size);

    /**
     * 恢复日记（从回收站）
     */
    void restoreDiary(Long userId, Long diaryId);
}
