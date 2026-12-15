package com.memorybox.module.diary.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.memorybox.common.exception.BusinessException;
import com.memorybox.common.result.CursorPageResponse;
import com.memorybox.common.util.DiaryCryptoUtil;
import com.memorybox.module.ai.service.DiaryVectorIndexService;
import com.memorybox.module.diary.dto.*;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.entity.DiaryImage;
import com.memorybox.module.diary.entity.MemoryReminder;
import com.memorybox.module.diary.entity.Tag;
import com.memorybox.module.diary.mapper.DiaryImageMapper;
import com.memorybox.module.diary.mapper.DiaryMapper;
import com.memorybox.module.diary.mapper.MemoryReminderMapper;
import com.memorybox.module.diary.mapper.TagMapper;
import com.memorybox.module.diary.service.DiaryService;
import com.memorybox.module.user.entity.UserSettings;
import com.memorybox.module.user.mapper.UserSettingsMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DiaryServiceImpl implements DiaryService {

    private final DiaryMapper diaryMapper;
    private final DiaryImageMapper diaryImageMapper;
    private final TagMapper tagMapper;
    private final MemoryReminderMapper memoryReminderMapper;
    private final UserSettingsMapper userSettingsMapper;
    private final DiaryCryptoUtil diaryCryptoUtil;
    private final DiaryVectorIndexService diaryVectorIndexService;
    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional
    public DiaryResponse createDiary(Long userId, CreateDiaryRequest request) {
        UserSettings settings = loadUserSettings(userId);
        boolean defaultPrivate = settings != null && Boolean.TRUE.equals(settings.getDefaultPrivate());
        boolean defaultEncrypted = settings != null && Boolean.TRUE.equals(settings.getEncryptContent());

        boolean targetPrivate = request.getIsPrivate() != null ? request.getIsPrivate() : defaultPrivate;
        boolean targetEncrypted = request.getIsEncrypted() != null ? request.getIsEncrypted() : defaultEncrypted;
        String plainContent = request.getContent();

        Diary diary = new Diary();
        diary.setUserId(userId);
        diary.setTitle(request.getTitle());
        diary.setDiaryDate(request.getDiaryDate());
        diary.setMood(request.getMood());
        diary.setWeather(request.getWeather());
        diary.setLocationCity(request.getLocationCity());
        diary.setLocationLat(request.getLocationLat());
        diary.setLocationLng(request.getLocationLng());
        diary.setIsPrivate(targetPrivate);
        diary.setIsEncrypted(targetEncrypted);
        diary.setIsFavorited(false);

        applyContentWithEncryption(diary, userId, plainContent, targetEncrypted);
        diary.setWordCount(plainContent != null ? plainContent.length() : 0);

        diaryMapper.insert(diary);

        if (request.getTagIds() != null && !request.getTagIds().isEmpty()) {
            saveDiaryTags(diary.getId(), request.getTagIds());
        }

        if (request.getImageUrls() != null && !request.getImageUrls().isEmpty()) {
            saveDiaryImages(diary.getId(), userId, request.getImageUrls());
        }

        diaryVectorIndexService.upsertDiary(userId, diary, plainContent);

        return getDiaryById(userId, diary.getId());
    }

    @Override
    public DiaryResponse getDiaryById(Long userId, Long diaryId) {
        Diary diary = diaryMapper.selectOne(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getId, diaryId)
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt));

        if (diary == null) {
            throw BusinessException.notFound("日记不存在");
        }

        return convertToDiaryResponse(diary);
    }

    @Override
    public IPage<DiaryResponse> getDiaryList(Long userId, DiaryListRequest request) {
        Page<Diary> page = new Page<>(request.getPage(), request.getSize());

        IPage<Diary> diaryPage = diaryMapper.selectDiaryPage(
                page,
                userId,
                request.getStartDate(),
                request.getEndDate(),
                request.getMood(),
                request.getTagId(),
                request.getIsFavorited(),
                request.getKeyword(),
                request.getOrderBy(),
                // 排序方向会拼接进 SQL（${}），只允许 asc/desc
                "asc".equalsIgnoreCase(request.getOrderDir()) ? "asc" : "desc"
        );

        IPage<DiaryResponse> responsePage = new Page<>(diaryPage.getCurrent(), diaryPage.getSize(), diaryPage.getTotal());
        List<DiaryResponse> responseList = diaryPage.getRecords().stream()
                .map(this::convertToDiaryResponse)
                .collect(Collectors.toList());
        responsePage.setRecords(responseList);

        return responsePage;
    }

    @Override
    @Transactional
    public DiaryResponse updateDiary(Long userId, Long diaryId, UpdateDiaryRequest request) {
        Diary diary = diaryMapper.selectOne(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getId, diaryId)
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt));

        if (diary == null) {
            throw BusinessException.notFound("日记不存在");
        }

        if (request.getTitle() != null) {
            diary.setTitle(request.getTitle());
        }
        if (request.getDiaryDate() != null) {
            diary.setDiaryDate(request.getDiaryDate());
        }
        if (request.getMood() != null) {
            diary.setMood(request.getMood());
        }
        if (request.getWeather() != null) {
            diary.setWeather(request.getWeather());
        }
        if (request.getLocationCity() != null) {
            diary.setLocationCity(request.getLocationCity());
        }
        if (request.getLocationLat() != null) {
            diary.setLocationLat(request.getLocationLat());
        }
        if (request.getLocationLng() != null) {
            diary.setLocationLng(request.getLocationLng());
        }
        if (request.getIsPrivate() != null) {
            diary.setIsPrivate(request.getIsPrivate());
        }
        if (request.getIsFavorited() != null) {
            diary.setIsFavorited(request.getIsFavorited());
        }

        boolean currentEncrypted = Boolean.TRUE.equals(diary.getIsEncrypted());
        boolean targetEncrypted = request.getIsEncrypted() != null ? request.getIsEncrypted() : currentEncrypted;
        if (request.getIsEncrypted() != null) {
            diary.setIsEncrypted(targetEncrypted);
        }

        if (request.getContent() != null) {
            String plainContent = request.getContent();
            applyContentWithEncryption(diary, userId, plainContent, targetEncrypted);
            diary.setWordCount(plainContent.length());
        } else if (request.getIsEncrypted() != null && currentEncrypted != targetEncrypted) {
            String plainContent = resolvePlainContent(diary, userId);
            applyContentWithEncryption(diary, userId, plainContent, targetEncrypted);
            diary.setWordCount(plainContent != null ? plainContent.length() : 0);
        }

        diaryMapper.updateById(diary);

        if (request.getTagIds() != null) {
            jdbcTemplate.update("DELETE FROM diary_tags WHERE diary_id = ?", diaryId);
            if (!request.getTagIds().isEmpty()) {
                saveDiaryTags(diaryId, request.getTagIds());
            }
        }

        if (request.getImageUrls() != null) {
            diaryImageMapper.delete(new LambdaQueryWrapper<DiaryImage>()
                    .eq(DiaryImage::getDiaryId, diaryId));
            if (!request.getImageUrls().isEmpty()) {
                saveDiaryImages(diaryId, userId, request.getImageUrls());
            }
        }

        // 加密日记不建索引，普通日记直接读 content，无需在此解密
        diaryVectorIndexService.upsertDiary(userId, diary, null);

        return getDiaryById(userId, diaryId);
    }

    @Override
    @Transactional
    public void deleteDiary(Long userId, Long diaryId) {
        Diary diary = diaryMapper.selectOne(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getId, diaryId)
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt));

        if (diary == null) {
            throw BusinessException.notFound("日记不存在");
        }

        LambdaUpdateWrapper<Diary> updateWrapper = new LambdaUpdateWrapper<>();
        updateWrapper.eq(Diary::getId, diaryId)
                .set(Diary::getDeletedAt, LocalDateTime.now());
        diaryMapper.update(null, updateWrapper);
        diaryVectorIndexService.removeDiary(userId, diaryId);
    }

    @Override
    @Transactional
    public void permanentlyDeleteDiary(Long userId, Long diaryId) {
        Long exists = jdbcTemplate.queryForObject(
                "SELECT COUNT(1) FROM diaries WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL",
                Long.class,
                diaryId,
                userId
        );
        if (exists == null || exists == 0) {
            throw BusinessException.notFound("日记不存在或不在回收站");
        }

        jdbcTemplate.update("DELETE FROM diary_tags WHERE diary_id = ?", diaryId);
        diaryImageMapper.delete(new LambdaQueryWrapper<DiaryImage>()
                .eq(DiaryImage::getDiaryId, diaryId));
        diaryVectorIndexService.removeDiary(userId, diaryId);
        jdbcTemplate.update("DELETE FROM diaries WHERE id = ? AND user_id = ?", diaryId, userId);
    }

    @Override
    @Transactional
    public void toggleFavorite(Long userId, Long diaryId) {
        Diary diary = diaryMapper.selectOne(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getId, diaryId)
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt));

        if (diary == null) {
            throw BusinessException.notFound("日记不存在");
        }

        LambdaUpdateWrapper<Diary> updateWrapper = new LambdaUpdateWrapper<>();
        updateWrapper.eq(Diary::getId, diaryId)
                .set(Diary::getIsFavorited, !diary.getIsFavorited());
        diaryMapper.update(null, updateWrapper);
    }

    private DiaryResponse convertToDiaryResponse(Diary diary) {
        DiaryResponse response = new DiaryResponse();
        BeanUtils.copyProperties(diary, response);
        // 列表/详情展示用宽松解密：单条解密失败只置空正文，不让整个列表报错
        response.setContent(diaryCryptoUtil.plainContentOrNull(diary));

        List<DiaryImage> images = diaryImageMapper.selectList(new LambdaQueryWrapper<DiaryImage>()
                .eq(DiaryImage::getDiaryId, diary.getId())
                .orderByAsc(DiaryImage::getSortOrder));
        response.setImages(images.stream().map(this::convertToDiaryImageResponse).collect(Collectors.toList()));

        List<Tag> tags = tagMapper.selectByDiaryId(diary.getId());
        response.setTags(tags.stream().map(this::convertToTagResponse).collect(Collectors.toList()));

        return response;
    }

    private DiaryImageResponse convertToDiaryImageResponse(DiaryImage image) {
        DiaryImageResponse response = new DiaryImageResponse();
        BeanUtils.copyProperties(image, response);
        return response;
    }

    private TagResponse convertToTagResponse(Tag tag) {
        TagResponse response = new TagResponse();
        BeanUtils.copyProperties(tag, response);
        return response;
    }

    private void saveDiaryTags(Long diaryId, List<Long> tagIds) {
        for (Long tagId : tagIds) {
            jdbcTemplate.update("INSERT INTO diary_tags (diary_id, tag_id) VALUES (?, ?)", diaryId, tagId);
        }
    }

    private void saveDiaryImages(Long diaryId, Long userId, List<String> imageUrls) {
        for (int i = 0; i < imageUrls.size(); i++) {
            DiaryImage image = new DiaryImage();
            image.setDiaryId(diaryId);
            image.setUserId(userId);
            image.setUrl(imageUrls.get(i));
            image.setSortOrder(i);
            diaryImageMapper.insert(image);
        }
    }

    @Override
    public CursorPageResponse<DiaryResponse> getTimeline(Long userId, String cursorDate, Long cursorId, int size) {
        List<Diary> diaries = diaryMapper.selectTimeline(userId, cursorDate, cursorId, size + 1);

        boolean hasMore = diaries.size() > size;
        String nextCursorDate = null;
        Long nextCursorId = null;

        if (hasMore) {
            diaries = diaries.subList(0, size);
            Diary lastDiary = diaries.get(diaries.size() - 1);
            nextCursorDate = lastDiary.getDiaryDate().toString();
            nextCursorId = lastDiary.getId();
        }

        List<DiaryResponse> responseList = diaries.stream()
                .map(this::convertToDiaryResponse)
                .collect(Collectors.toList());

        return new CursorPageResponse<>(responseList, hasMore, nextCursorDate, nextCursorId);
    }

    @Override
    public List<DiaryResponse> getOnThisDay(Long userId, int month, int day) {
        List<Diary> diaries = diaryMapper.selectOnThisDay(userId, month, day);
        recordOnThisDayReminderIfNeeded(userId, month, day, diaries.size());
        return diaries.stream()
                .map(this::convertToDiaryResponse)
                .collect(Collectors.toList());
    }

    @Override
    public OnThisDayReminderStatusResponse getOnThisDayReminderStatus(Long userId) {
        UserSettings settings = loadUserSettings(userId);
        boolean notifyEnabled = settings == null || !Boolean.FALSE.equals(settings.getNotifyOnThisDay());

        LocalDate today = LocalDate.now();
        MemoryReminder todayRecord = memoryReminderMapper.selectOne(
                new LambdaQueryWrapper<MemoryReminder>()
                        .eq(MemoryReminder::getUserId, userId)
                        .eq(MemoryReminder::getRemindDate, today)
                        .orderByDesc(MemoryReminder::getId)
                        .last("LIMIT 1")
        );

        OnThisDayReminderStatusResponse response = new OnThisDayReminderStatusResponse();
        response.setNotifyEnabled(notifyEnabled);
        response.setPushedToday(todayRecord != null);
        response.setDiaryCount(todayRecord != null ? todayRecord.getDiaryCount() : 0);
        response.setPushedAt(todayRecord != null ? todayRecord.getPushedAt() : null);
        return response;
    }

    @Override
    public List<OnThisDayReminderRecordResponse> listOnThisDayReminderRecords(Long userId, int size) {
        List<MemoryReminder> records = memoryReminderMapper.selectList(
                new LambdaQueryWrapper<MemoryReminder>()
                        .eq(MemoryReminder::getUserId, userId)
                        .orderByDesc(MemoryReminder::getRemindDate)
                        .orderByDesc(MemoryReminder::getId)
                        .last("LIMIT " + Math.max(1, size))
        );

        List<OnThisDayReminderRecordResponse> response = new ArrayList<>(records.size());
        for (MemoryReminder item : records) {
            OnThisDayReminderRecordResponse dto = new OnThisDayReminderRecordResponse();
            dto.setRemindDate(item.getRemindDate());
            dto.setDiaryCount(item.getDiaryCount());
            dto.setPushedAt(item.getPushedAt());
            response.add(dto);
        }
        return response;
    }

    @Override
    public IPage<DiaryResponse> getTrashList(Long userId, int page, int size) {
        Page<Diary> diaryPage = new Page<>(page, size);
        IPage<Diary> resultPage = diaryMapper.selectTrashPage(diaryPage, userId);

        IPage<DiaryResponse> responsePage = new Page<>(resultPage.getCurrent(), resultPage.getSize(), resultPage.getTotal());
        List<DiaryResponse> responseList = resultPage.getRecords().stream()
                .map(this::convertToDiaryResponse)
                .collect(Collectors.toList());
        responsePage.setRecords(responseList);

        return responsePage;
    }

    @Override
    public IPage<DiaryResponse> getFavoriteList(Long userId, int page, int size) {
        Page<Diary> diaryPage = new Page<>(page, size);
        IPage<Diary> resultPage = diaryMapper.selectFavoritePage(diaryPage, userId);

        IPage<DiaryResponse> responsePage = new Page<>(resultPage.getCurrent(), resultPage.getSize(), resultPage.getTotal());
        List<DiaryResponse> responseList = resultPage.getRecords().stream()
                .map(this::convertToDiaryResponse)
                .collect(Collectors.toList());
        responsePage.setRecords(responseList);

        return responsePage;
    }

    @Override
    @Transactional
    public void restoreDiary(Long userId, Long diaryId) {
        String sql = "UPDATE diaries SET deleted_at = NULL " +
                     "WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL";

        int updated = jdbcTemplate.update(sql, diaryId, userId);

        if (updated == 0) {
            throw BusinessException.notFound("日记不存在或无权操作");
        }

        Diary restoredDiary = diaryMapper.selectOne(new LambdaQueryWrapper<Diary>()
                .eq(Diary::getId, diaryId)
                .eq(Diary::getUserId, userId)
                .isNull(Diary::getDeletedAt));
        if (restoredDiary != null) {
            diaryVectorIndexService.upsertDiary(userId, restoredDiary, null);
        }
    }

    private UserSettings loadUserSettings(Long userId) {
        return userSettingsMapper.selectOne(new LambdaQueryWrapper<UserSettings>()
                .eq(UserSettings::getUserId, userId));
    }

    private void recordOnThisDayReminderIfNeeded(Long userId, int month, int day, int diaryCount) {
        if (diaryCount <= 0) {
            return;
        }

        LocalDate today = LocalDate.now();
        if (today.getMonthValue() != month || today.getDayOfMonth() != day) {
            return;
        }

        UserSettings settings = loadUserSettings(userId);
        if (settings != null && Boolean.FALSE.equals(settings.getNotifyOnThisDay())) {
            return;
        }

        MemoryReminder existing = memoryReminderMapper.selectOne(
                new LambdaQueryWrapper<MemoryReminder>()
                        .eq(MemoryReminder::getUserId, userId)
                        .eq(MemoryReminder::getRemindDate, today)
                        .last("LIMIT 1")
        );

        if (existing == null) {
            MemoryReminder reminder = new MemoryReminder();
            reminder.setUserId(userId);
            reminder.setRemindDate(today);
            reminder.setDiaryCount(diaryCount);
            reminder.setPushedAt(LocalDateTime.now());
            memoryReminderMapper.insert(reminder);
            return;
        }

        if (!Objects.equals(existing.getDiaryCount(), diaryCount)) {
            existing.setDiaryCount(diaryCount);
            memoryReminderMapper.updateById(existing);
        }
    }

    private String resolvePlainContent(Diary diary, Long userId) {
        if (diary == null) {
            return null;
        }
        if (Boolean.TRUE.equals(diary.getIsEncrypted())) {
            return diaryCryptoUtil.decrypt(userId, diary.getContentEncrypted());
        }
        return diary.getContent();
    }

    private void applyContentWithEncryption(Diary diary, Long userId, String plainContent, boolean isEncrypted) {
        if (isEncrypted) {
            diary.setContent(null);
            diary.setContentEncrypted(diaryCryptoUtil.encrypt(userId, plainContent));
        } else {
            diary.setContent(plainContent);
            diary.setContentEncrypted(null);
        }
    }
}
