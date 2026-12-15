package com.memorybox.module.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.memorybox.common.exception.BusinessException;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.admin.dto.*;
import com.memorybox.module.admin.entity.AdminLog;
import com.memorybox.module.admin.entity.AdminSystemSettings;
import com.memorybox.module.admin.mapper.AdminLogMapper;
import com.memorybox.module.admin.mapper.AdminSystemSettingsMapper;
import com.memorybox.module.admin.service.AdminService;
import com.memorybox.module.ai.entity.AiResult;
import com.memorybox.module.ai.mapper.AiResultMapper;
import com.memorybox.module.ai.service.DiaryVectorIndexService;
import com.memorybox.module.auth.entity.RefreshToken;
import com.memorybox.module.auth.entity.User;
import com.memorybox.module.auth.mapper.RefreshTokenMapper;
import com.memorybox.module.auth.mapper.UserMapper;
import com.memorybox.module.diary.entity.Diary;
import com.memorybox.module.diary.entity.Tag;
import com.memorybox.module.diary.mapper.DiaryMapper;
import com.memorybox.module.diary.mapper.TagMapper;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private static final String DEFAULT_USER_ROLE = "USER";
    private static final String PASSWORD_CHARS =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static final String ACTION_BAN_USER = "BAN_USER";
    private static final String ACTION_UNBAN_USER = "UNBAN_USER";
    private static final String ACTION_RESET_PASSWORD = "RESET_PASSWORD";
    private static final String ACTION_DELETE_DIARY = "DELETE_DIARY";
    private static final String ACTION_VIEW_PRIVATE_DIARY = "VIEW_PRIVATE_DIARY";
    private static final String ACTION_CREATE_TAG = "CREATE_TAG";
    private static final String ACTION_UPDATE_TAG = "UPDATE_TAG";
    private static final String ACTION_DELETE_TAG = "DELETE_TAG";

    private final UserMapper userMapper;
    private final DiaryMapper diaryMapper;
    private final TagMapper tagMapper;
    private final AiResultMapper aiResultMapper;
    private final RefreshTokenMapper refreshTokenMapper;
    private final AdminLogMapper adminLogMapper;
    private final AdminSystemSettingsMapper adminSystemSettingsMapper;
    private final DiaryVectorIndexService diaryVectorIndexService;
    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;

    @Value("${ai.base-url:}")
    private String aiBaseUrl;

    @Value("${ai.model:}")
    private String aiModel;

    @Value("${upload.path:}")
    private String uploadPath;

    @Value("${spring.servlet.multipart.max-file-size:10MB}")
    private String maxFileSize;

    private volatile AdminSystemSettingsResponse runtimeSettings;

    @PostConstruct
    public void initSettings() {
        seedSystemSettingsIfAbsent();
        AdminSystemSettings settings = adminSystemSettingsMapper.selectById(1L);
        if (settings == null) {
            settings = new AdminSystemSettings();
            settings.setId(1L);
            settings.setAiBaseUrl(aiBaseUrl);
            settings.setAiModel(aiModel);
            settings.setUploadPath(uploadPath);
            settings.setUploadMaxFileSizeMb(parseMaxFileMb(maxFileSize));
            settings.setAllowRegister(true);
        }
        this.runtimeSettings = toSettingsResponse(settings);
    }

    private void seedSystemSettingsIfAbsent() {
        try {
            jdbcTemplate.update(
                    "INSERT INTO admin_system_settings " +
                            "(id, ai_base_url, ai_model, upload_path, upload_max_file_size_mb, allow_register) " +
                            "SELECT 1, ?, ?, ?, ?, 1 FROM DUAL " +
                            "WHERE NOT EXISTS (SELECT 1 FROM admin_system_settings WHERE id = 1)",
                    aiBaseUrl,
                    aiModel,
                    uploadPath,
                    parseMaxFileMb(maxFileSize)
            );
        } catch (Exception ex) {
            log.warn("Seed admin_system_settings failed, continue with runtime defaults", ex);
        }
    }

    @Override
    public AdminOverviewResponse getOverview() {
        AdminOverviewResponse response = new AdminOverviewResponse();
        response.setTotalUsers(userMapper.selectCount(new LambdaQueryWrapper<>()));

        QueryWrapper<Diary> activeUserQuery = new QueryWrapper<>();
        activeUserQuery.select("DISTINCT user_id")
                .isNull("deleted_at")
                .eq("diary_date", LocalDate.now());
        response.setActiveUsersToday((long) diaryMapper.selectObjs(activeUserQuery).size());

        response.setTotalDiaries(
                diaryMapper.selectCount(new LambdaQueryWrapper<Diary>()
                        .isNull(Diary::getDeletedAt))
        );

        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        LocalDateTime tomorrowStart = LocalDate.now().plusDays(1).atStartOfDay();
        response.setAiCallsToday(
                aiResultMapper.selectCount(new LambdaQueryWrapper<AiResult>()
                        .ge(AiResult::getCreatedAt, todayStart)
                        .lt(AiResult::getCreatedAt, tomorrowStart))
        );
        return response;
    }

    @Override
    public IPage<AdminUserResponse> getUserPage(
            int page,
            int size,
            String keyword,
            Integer status,
            String role
    ) {
        LambdaQueryWrapper<User> wrapper = new LambdaQueryWrapper<User>()
                .eq(status != null, User::getStatus, status)
                .eq(StringUtils.hasText(role), User::getRole, role == null ? null : role.toUpperCase())
                .orderByDesc(User::getCreatedAt);

        if (StringUtils.hasText(keyword)) {
            wrapper.and(w -> w.like(User::getNickname, keyword)
                    .or().like(User::getEmail, keyword)
                    .or().like(User::getPhone, keyword));
        }

        Page<User> userPage = userMapper.selectPage(new Page<>(page, size), wrapper);
        Page<AdminUserResponse> responsePage = new Page<>(
                userPage.getCurrent(),
                userPage.getSize(),
                userPage.getTotal()
        );
        responsePage.setRecords(userPage.getRecords().stream().map(this::toAdminUser).toList());
        return responsePage;
    }

    @Override
    public AdminUserResponse getUserById(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        return toAdminUser(user);
    }

    @Override
    public void banUser(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        user.setStatus(0);
        userMapper.updateById(user);
        revokeAllRefreshTokens(userId);
        recordAdminAction(ACTION_BAN_USER, formatUserTarget(user));
    }

    @Override
    public void unbanUser(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        user.setStatus(1);
        userMapper.updateById(user);
        recordAdminAction(ACTION_UNBAN_USER, formatUserTarget(user));
    }

    @Override
    public AdminResetPasswordResponse resetPassword(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.notFound("用户不存在");
        }
        String tempPassword = generateTempPassword(10);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        userMapper.updateById(user);
        revokeAllRefreshTokens(userId);
        recordAdminAction(ACTION_RESET_PASSWORD, formatUserTarget(user));
        return new AdminResetPasswordResponse(userId, tempPassword);
    }

    @Override
    public IPage<AdminDiaryResponse> getDiaryPage(
            int page,
            int size,
            String keyword,
            Long userId,
            String mood,
            String startDate,
            String endDate
    ) {
        LambdaQueryWrapper<Diary> wrapper = new LambdaQueryWrapper<Diary>()
                .eq(userId != null, Diary::getUserId, userId)
                .eq(StringUtils.hasText(mood), Diary::getMood, mood)
                .isNull(Diary::getDeletedAt)
                .orderByDesc(Diary::getDiaryDate)
                .orderByDesc(Diary::getId);

        if (StringUtils.hasText(keyword)) {
            wrapper.and(w -> w.like(Diary::getTitle, keyword)
                    .or().like(Diary::getContent, keyword));
        }
        if (StringUtils.hasText(startDate)) {
            wrapper.ge(Diary::getDiaryDate, LocalDate.parse(startDate, DateTimeFormatter.ISO_DATE));
        }
        if (StringUtils.hasText(endDate)) {
            wrapper.le(Diary::getDiaryDate, LocalDate.parse(endDate, DateTimeFormatter.ISO_DATE));
        }

        Page<Diary> diaryPage = diaryMapper.selectPage(new Page<>(page, size), wrapper);

        Set<Long> userIds = diaryPage.getRecords().stream()
                .map(Diary::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, User> userMap = userIds.isEmpty()
                ? Map.of()
                : userMapper.selectBatchIds(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));

        Page<AdminDiaryResponse> responsePage = new Page<>(
                diaryPage.getCurrent(),
                diaryPage.getSize(),
                diaryPage.getTotal()
        );
        responsePage.setRecords(diaryPage.getRecords().stream()
                .map(item -> toAdminDiary(item, userMap.get(item.getUserId())))
                .toList());
        return responsePage;
    }

    @Override
    public AdminDiaryResponse getDiaryById(Long diaryId) {
        Diary diary = diaryMapper.selectById(diaryId);
        if (diary == null) {
            throw BusinessException.notFound("日记不存在");
        }
        User user = userMapper.selectById(diary.getUserId());
        if (Boolean.TRUE.equals(diary.getIsPrivate())) {
            recordAdminAction(ACTION_VIEW_PRIVATE_DIARY, formatDiaryTarget(diary, user));
        }
        return toAdminDiary(diary, user);
    }

    @Override
    public void deleteDiary(Long diaryId) {
        Diary diary = diaryMapper.selectById(diaryId);
        if (diary == null) {
            throw BusinessException.notFound("日记不存在或已删除");
        }
        User user = userMapper.selectById(diary.getUserId());

        int affected = diaryMapper.hardDeleteById(diaryId);
        if (affected <= 0) {
            throw BusinessException.notFound("日记不存在或已删除");
        }
        diaryVectorIndexService.removeDiary(diary.getUserId(), diaryId);
        recordAdminAction(ACTION_DELETE_DIARY, formatDiaryTarget(diary, user));
    }

    @Override
    public IPage<AdminTagResponse> getTagPage(int page, int size, String keyword, Long userId, Boolean isPreset) {
        return tagMapper.selectAdminTagPage(new Page<>(page, size), keyword, userId, isPreset);
    }

    @Override
    public AdminTagResponse createTag(AdminCreateTagRequest request) {
        Long ownerUserId = request.getUserId() != null ? request.getUserId() : SecurityUtil.requireCurrentUserId();
        User owner = userMapper.selectById(ownerUserId);
        if (owner == null) {
            throw BusinessException.notFound("标签所属用户不存在");
        }

        String name = request.getName() == null ? null : request.getName().trim();
        Tag existingTag = tagMapper.selectOne(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getUserId, ownerUserId)
                .eq(Tag::getName, name));
        if (existingTag != null) {
            throw BusinessException.of("标签名称已存在");
        }

        Tag tag = new Tag();
        tag.setUserId(ownerUserId);
        tag.setName(name);
        tag.setColor(StringUtils.hasText(request.getColor()) ? request.getColor().trim() : "#3B82F6");
        tag.setIcon(StringUtils.hasText(request.getIcon()) ? request.getIcon().trim() : null);
        tag.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        tag.setIsPreset(request.getIsPreset() != null ? request.getIsPreset() : false);
        tagMapper.insert(tag);

        AdminTagResponse response = requireAdminTag(tag.getId());
        recordAdminAction(ACTION_CREATE_TAG, formatTagTarget(response));
        return response;
    }

    @Override
    public AdminTagResponse updateTag(Long tagId, AdminUpdateTagRequest request) {
        Tag tag = tagMapper.selectById(tagId);
        if (tag == null) {
            throw BusinessException.notFound("标签不存在");
        }

        if (StringUtils.hasText(request.getName())) {
            String name = request.getName().trim();
            Tag existingTag = tagMapper.selectOne(new LambdaQueryWrapper<Tag>()
                    .eq(Tag::getUserId, tag.getUserId())
                    .eq(Tag::getName, name)
                    .ne(Tag::getId, tagId));
            if (existingTag != null) {
                throw BusinessException.of("标签名称已存在");
            }
            tag.setName(name);
        }
        if (request.getColor() != null) {
            tag.setColor(StringUtils.hasText(request.getColor()) ? request.getColor().trim() : tag.getColor());
        }
        if (request.getIcon() != null) {
            tag.setIcon(StringUtils.hasText(request.getIcon()) ? request.getIcon().trim() : null);
        }
        if (request.getSortOrder() != null) {
            tag.setSortOrder(request.getSortOrder());
        }
        if (request.getIsPreset() != null) {
            tag.setIsPreset(request.getIsPreset());
        }
        tagMapper.updateById(tag);

        AdminTagResponse response = requireAdminTag(tagId);
        recordAdminAction(ACTION_UPDATE_TAG, formatTagTarget(response));
        return response;
    }

    @Override
    public void deleteTag(Long tagId) {
        AdminTagResponse response = requireAdminTag(tagId);

        jdbcTemplate.update("DELETE FROM diary_tags WHERE tag_id = ?", tagId);
        tagMapper.deleteById(tagId);
        recordAdminAction(ACTION_DELETE_TAG, formatTagTarget(response));
    }

    @Override
    public AdminAiStatsResponse getAiStats(String period) {
        String periodType = StringUtils.hasText(period) ? period.toLowerCase() : "month";
        LocalDateTime start;
        LocalDateTime end = LocalDateTime.now();

        if ("today".equals(periodType)) {
            start = LocalDate.now().atStartOfDay();
        } else {
            start = LocalDate.now().withDayOfMonth(1).atStartOfDay();
            periodType = "month";
        }

        List<AiResult> list = aiResultMapper.selectList(
                new LambdaQueryWrapper<AiResult>()
                        .ge(AiResult::getCreatedAt, start)
                        .lt(AiResult::getCreatedAt, end)
        );

        Map<String, Long> typeDistribution = list.stream()
                .collect(Collectors.groupingBy(
                        item -> StringUtils.hasText(item.getType()) ? item.getType() : "unknown",
                        LinkedHashMap::new,
                        Collectors.counting()
                ));
        Long totalTokens = list.stream()
                .map(AiResult::getTokensUsed)
                .filter(Objects::nonNull)
                .mapToLong(Integer::longValue)
                .sum();

        AdminAiStatsResponse response = new AdminAiStatsResponse();
        response.setPeriodType(periodType);
        response.setTotalCalls((long) list.size());
        response.setTotalTokensUsed(totalTokens);
        response.setTypeDistribution(typeDistribution);
        return response;
    }

    @Override
    public IPage<AdminLogResponse> getLogPage(int page, int size, String type, String startDate, String endDate) {
        LambdaQueryWrapper<AdminLog> wrapper = new LambdaQueryWrapper<AdminLog>()
                .eq(StringUtils.hasText(type), AdminLog::getAction, type)
                .orderByDesc(AdminLog::getCreatedAt)
                .orderByDesc(AdminLog::getId);

        if (StringUtils.hasText(startDate)) {
            LocalDateTime from = LocalDate.parse(startDate, DateTimeFormatter.ISO_DATE).atStartOfDay();
            wrapper.ge(AdminLog::getCreatedAt, from);
        }
        if (StringUtils.hasText(endDate)) {
            LocalDateTime to = LocalDate.parse(endDate, DateTimeFormatter.ISO_DATE).plusDays(1).atStartOfDay();
            wrapper.lt(AdminLog::getCreatedAt, to);
        }

        Page<AdminLog> logPage = adminLogMapper.selectPage(new Page<>(page, size), wrapper);

        Page<AdminLogResponse> responsePage = new Page<>(
                logPage.getCurrent(),
                logPage.getSize(),
                logPage.getTotal()
        );
        responsePage.setRecords(logPage.getRecords().stream()
                .map(item -> new AdminLogResponse(
                        item.getCreatedAt(),
                        item.getOperator(),
                        item.getAction(),
                        item.getTarget(),
                        item.getIp()
                ))
                .toList());
        return responsePage;
    }

    @Override
    public AdminSystemSettingsResponse getSystemSettings() {
        if (runtimeSettings == null) {
            initSettings();
        }
        return runtimeSettings;
    }

    @Override
    public AdminSystemSettingsResponse updateSystemSettings(AdminSystemSettingsRequest request) {
        AdminSystemSettingsResponse current = getSystemSettings();
        AdminSystemSettingsResponse next = new AdminSystemSettingsResponse();
        BeanUtils.copyProperties(current, next);

        if (StringUtils.hasText(request.getAiBaseUrl())) {
            next.setAiBaseUrl(request.getAiBaseUrl().trim());
        }
        if (StringUtils.hasText(request.getAiModel())) {
            next.setAiModel(request.getAiModel().trim());
        }
        if (StringUtils.hasText(request.getUploadPath())) {
            next.setUploadPath(request.getUploadPath().trim());
        }
        if (request.getUploadMaxFileSizeMb() != null && request.getUploadMaxFileSizeMb() > 0) {
            next.setUploadMaxFileSizeMb(request.getUploadMaxFileSizeMb());
        }
        if (request.getAllowRegister() != null) {
            next.setAllowRegister(request.getAllowRegister());
        }

        AdminSystemSettings settings = adminSystemSettingsMapper.selectById(1L);
        if (settings == null) {
            settings = new AdminSystemSettings();
            settings.setId(1L);
        }
        settings.setAiBaseUrl(next.getAiBaseUrl());
        settings.setAiModel(next.getAiModel());
        settings.setUploadPath(next.getUploadPath());
        settings.setUploadMaxFileSizeMb(next.getUploadMaxFileSizeMb());
        settings.setAllowRegister(next.getAllowRegister());

        if (settings.getId() != null && adminSystemSettingsMapper.selectById(settings.getId()) != null) {
            adminSystemSettingsMapper.updateById(settings);
        } else {
            adminSystemSettingsMapper.insert(settings);
        }

        AdminSystemSettings latest = adminSystemSettingsMapper.selectById(1L);
        runtimeSettings = toSettingsResponse(latest != null ? latest : settings);
        return runtimeSettings;
    }

    private void revokeAllRefreshTokens(Long userId) {
        refreshTokenMapper.update(null,
                new LambdaUpdateWrapper<RefreshToken>()
                        .eq(RefreshToken::getUserId, userId)
                        .eq(RefreshToken::getIsRevoked, false)
                        .set(RefreshToken::getIsRevoked, true)
        );
    }

    private void recordAdminAction(String action, String target) {
        try {
            Long operatorId = SecurityUtil.getCurrentUserId();
            String operator = "admin";
            if (operatorId != null) {
                User opUser = userMapper.selectById(operatorId);
                if (opUser != null) {
                    if (StringUtils.hasText(opUser.getNickname())) {
                        operator = opUser.getNickname();
                    } else if (StringUtils.hasText(opUser.getEmail())) {
                        operator = opUser.getEmail();
                    } else if (StringUtils.hasText(opUser.getPhone())) {
                        operator = opUser.getPhone();
                    } else {
                        operator = "admin#" + operatorId;
                    }
                }
            }

            AdminLog logItem = new AdminLog();
            logItem.setOperatorId(operatorId);
            logItem.setOperator(operator);
            logItem.setAction(action);
            logItem.setTarget(target);
            logItem.setIp(getCurrentRequestIp());
            adminLogMapper.insert(logItem);
        } catch (Exception ex) {
            log.warn("Record admin action failed: action={}, target={}", action, target, ex);
        }
    }

    private String getCurrentRequestIp() {
        try {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs == null) {
                return "-";
            }
            HttpServletRequest request = attrs.getRequest();
            if (request == null) {
                return "-";
            }

            String ip = request.getHeader("X-Forwarded-For");
            if (!StringUtils.hasText(ip) || "unknown".equalsIgnoreCase(ip)) {
                ip = request.getHeader("X-Real-IP");
            }
            if (!StringUtils.hasText(ip) || "unknown".equalsIgnoreCase(ip)) {
                ip = request.getRemoteAddr();
            }
            if (StringUtils.hasText(ip) && ip.contains(",")) {
                ip = ip.split(",")[0].trim();
            }
            return StringUtils.hasText(ip) ? ip : "-";
        } catch (Exception ex) {
            return "-";
        }
    }

    private AdminUserResponse toAdminUser(User user) {
        AdminUserResponse response = new AdminUserResponse();
        BeanUtils.copyProperties(user, response);
        response.setRole(resolveRole(user.getRole()));
        return response;
    }

    private AdminDiaryResponse toAdminDiary(Diary diary, User user) {
        AdminDiaryResponse response = new AdminDiaryResponse();
        BeanUtils.copyProperties(diary, response);
        response.setUserNickname(user == null ? "未知用户" : user.getNickname());
        return response;
    }

    private AdminTagResponse requireAdminTag(Long tagId) {
        AdminTagResponse response = tagMapper.selectAdminTagById(tagId);
        if (response == null) {
            throw BusinessException.notFound("标签不存在");
        }
        return response;
    }

    private String formatUserTarget(User user) {
        if (user == null) {
            return "user#-";
        }
        return "user#" + user.getId() + "(" + (StringUtils.hasText(user.getNickname()) ? user.getNickname() : "-") + ")";
    }

    private String formatDiaryTarget(Diary diary, User user) {
        String userPart = user == null ? "-" : ("user#" + user.getId() + "(" + (StringUtils.hasText(user.getNickname()) ? user.getNickname() : "-") + ")");
        return "diary#" + diary.getId() + " " + userPart;
    }

    private String formatTagTarget(AdminTagResponse tag) {
        if (tag == null) {
            return "tag#-";
        }
        return "tag#" + tag.getId() + "(" + (StringUtils.hasText(tag.getName()) ? tag.getName() : "-") + ")";
    }

    private AdminSystemSettingsResponse toSettingsResponse(AdminSystemSettings settings) {
        AdminSystemSettingsResponse response = new AdminSystemSettingsResponse();
        if (settings != null) {
            response.setId(settings.getId());
            response.setAiBaseUrl(settings.getAiBaseUrl());
            response.setAiModel(settings.getAiModel());
            response.setUploadPath(settings.getUploadPath());
            response.setUploadMaxFileSizeMb(settings.getUploadMaxFileSizeMb());
            response.setAllowRegister(settings.getAllowRegister());
            response.setCreatedAt(settings.getCreatedAt());
            response.setUpdatedAt(settings.getUpdatedAt());
        }
        return response;
    }

    private String resolveRole(String role) {
        if (!StringUtils.hasText(role)) {
            return DEFAULT_USER_ROLE;
        }
        return role.toUpperCase();
    }

    private int parseMaxFileMb(String value) {
        if (!StringUtils.hasText(value)) {
            return 10;
        }
        String normalized = value.trim().toUpperCase(Locale.ROOT);
        if (normalized.endsWith("MB")) {
            normalized = normalized.substring(0, normalized.length() - 2);
        }
        try {
            return Integer.parseInt(normalized.trim());
        } catch (NumberFormatException ignored) {
            return 10;
        }
    }

    private String generateTempPassword(int length) {
        StringBuilder builder = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            int idx = SECURE_RANDOM.nextInt(PASSWORD_CHARS.length());
            builder.append(PASSWORD_CHARS.charAt(idx));
        }
        return builder.toString();
    }
}
