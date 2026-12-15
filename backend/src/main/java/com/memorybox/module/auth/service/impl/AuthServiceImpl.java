package com.memorybox.module.auth.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.memorybox.common.config.JwtUtil;
import com.memorybox.common.exception.BusinessException;
import com.memorybox.module.admin.entity.AdminSystemSettings;
import com.memorybox.module.admin.mapper.AdminSystemSettingsMapper;
import com.memorybox.module.auth.dto.*;
import com.memorybox.module.auth.entity.RefreshToken;
import com.memorybox.module.auth.entity.SmsVerificationCode;
import com.memorybox.module.auth.entity.User;
import com.memorybox.module.auth.mapper.RefreshTokenMapper;
import com.memorybox.module.auth.mapper.SmsVerificationCodeMapper;
import com.memorybox.module.auth.mapper.UserMapper;
import com.memorybox.module.auth.service.AuthService;
import com.memorybox.module.auth.sms.AliyunSmsSender;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.DigestUtils;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Slf4j
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final String CODE_SCENE_REGISTER = "REGISTER";
    private static final String CODE_SCENE_RESET_PASSWORD = "RESET_PASSWORD";
    private static final int CODE_EXPIRE_MINUTES = 5;
    private static final int SEND_INTERVAL_SECONDS = 60;
    private static final int MAX_VERIFY_FAILS = 5;
    private static final int DAILY_SEND_LIMIT = 10;

    private final UserMapper userMapper;
    private final RefreshTokenMapper refreshTokenMapper;
    private final SmsVerificationCodeMapper smsVerificationCodeMapper;
    private final AdminSystemSettingsMapper adminSystemSettingsMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AliyunSmsSender aliyunSmsSender;
    private final PlatformTransactionManager transactionManager;

    @Override
    @Transactional
    public void sendRegisterCode(SendRegisterCodeRequest request) {
        checkAllowRegister();

        String phone = safeTrim(request.getPhone());
        Long count = userMapper.selectCount(new LambdaQueryWrapper<User>().eq(User::getPhone, phone));
        if (count > 0) {
            throw BusinessException.of("该手机号已被注册");
        }

        ensureSendInterval(phone, CODE_SCENE_REGISTER);
        String code = generateCode();
        aliyunSmsSender.sendRegisterCode(phone, code);
        saveSmsCode(phone, CODE_SCENE_REGISTER, code);
    }

    @Override
    @Transactional
    public TokenResponse register(RegisterRequest req, HttpServletRequest httpRequest) {
        checkAllowRegister();

        String email = safeTrim(req.getEmail());
        String phone = safeTrim(req.getPhone());

        // 1. 校验：邮箱或手机号至少填一个
        if (!StringUtils.hasText(email) && !StringUtils.hasText(phone)) {
            throw BusinessException.of("邮箱或手机号至少填写一个");
        }

        // 2. 检查账号是否已注册
        if (StringUtils.hasText(email)) {
            Long count = userMapper.selectCount(
                    new LambdaQueryWrapper<User>().eq(User::getEmail, email));
            if (count > 0) {
                throw BusinessException.of("该邮箱已被注册");
            }
        }
        if (StringUtils.hasText(phone)) {
            Long count = userMapper.selectCount(
                    new LambdaQueryWrapper<User>().eq(User::getPhone, phone));
            if (count > 0) {
                throw BusinessException.of("该手机号已被注册");
            }
        }

        // 3. 手机号注册需要验证码
        if (StringUtils.hasText(phone)) {
            if (!StringUtils.hasText(req.getVerifyCode())) {
                throw BusinessException.of("手机号注册需要验证码");
            }
            verifySmsCodeOrThrow(phone, CODE_SCENE_REGISTER, req.getVerifyCode());
        }

        // 4. 创建用户
        User user = new User();
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setNickname(StringUtils.hasText(req.getNickname()) ? req.getNickname() : "记录者");
        user.setStatus(1);
        user.setRole("USER");
        user.setPrivacyLock(false);
        userMapper.insert(user);

        // 5. 签发Token并保存设备信息
        return buildTokenResponse(user, httpRequest);
    }

    @Override
    @Transactional
    public TokenResponse login(LoginRequest req, HttpServletRequest httpRequest) {
        // 1. 按账号查用户（邮箱或手机号）
        User user = userMapper.selectOne(
                new LambdaQueryWrapper<User>()
                        .eq(User::getEmail, req.getAccount())
                        .or()
                        .eq(User::getPhone, req.getAccount())
        );

        if (user == null) throw BusinessException.of("账号不存在");
        if (user.getStatus() != 1) throw BusinessException.of("账号已被禁用");

        // 2. 校验密码
        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw BusinessException.of("密码错误");
        }

        // 3. 签发Token并保存refresh token
        return buildTokenResponse(user, httpRequest);
    }

    @Override
    @Transactional
    public TokenResponse refreshToken(RefreshTokenRequest request) {
        String refreshTokenStr = request.getRefreshToken();

        // 1. 验证token签名、有效期与类型
        Claims claims = jwtUtil.parseClaims(refreshTokenStr);
        if (claims == null || !"refresh".equals(claims.get("type"))) {
            throw BusinessException.of("无效的RefreshToken");
        }

        // 2. 获取userId
        Long userId = Long.parseLong(claims.getSubject());

        // 3. 验证数据库中的token
        String tokenHash = hashToken(refreshTokenStr);
        RefreshToken refreshToken = refreshTokenMapper.selectOne(
                new LambdaQueryWrapper<RefreshToken>()
                        .eq(RefreshToken::getTokenHash, tokenHash)
                        .eq(RefreshToken::getUserId, userId)
        );

        if (refreshToken == null) {
            throw BusinessException.of("RefreshToken不存在");
        }

        if (Boolean.TRUE.equals(refreshToken.getIsRevoked())) {
            throw BusinessException.of("RefreshToken已被撤销");
        }

        if (refreshToken.getExpireAt().isBefore(LocalDateTime.now())) {
            throw BusinessException.of("RefreshToken已过期");
        }

        // 4. 更新最后使用时间
        refreshToken.setLastUsedAt(LocalDateTime.now());
        refreshTokenMapper.updateById(refreshToken);

        // 5. 查询用户信息
        User user = userMapper.selectById(userId);
        if (user == null || user.getStatus() != 1) {
            throw BusinessException.of("用户不存在或已被禁用");
        }

        // 6. 生成新的access token
        String role = resolveRole(user);
        String newAccessToken = jwtUtil.generateAccessToken(userId, role);
        return new TokenResponse(newAccessToken, refreshTokenStr, user.getId(),
                role, user.getNickname(), user.getAvatarUrl());
    }

    @Override
    @Transactional
    public void logout(Long userId, String accessToken) {
        // 撤销该用户当前设备的所有refresh token
        refreshTokenMapper.update(null,
                new LambdaUpdateWrapper<RefreshToken>()
                        .eq(RefreshToken::getUserId, userId)
                        .eq(RefreshToken::getIsRevoked, false)
                        .set(RefreshToken::getIsRevoked, true)
        );
    }

    @Override
    public VerifyPinResponse verifyPin(Long userId, VerifyPinRequest request) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.of("用户不存在");
        }

        // 检查是否启用隐私锁
        if (!Boolean.TRUE.equals(user.getPrivacyLock())) {
            return new VerifyPinResponse(false, "未启用隐私锁");
        }

        // 检查 PIN 是否设置
        if (!StringUtils.hasText(user.getPinHash())) {
            return new VerifyPinResponse(false, "未设置 PIN 码");
        }

        // 验证 PIN
        if (passwordEncoder.matches(request.getPin(), user.getPinHash())) {
            return new VerifyPinResponse(true, "验证成功");
        } else {
            return new VerifyPinResponse(false, "PIN 码错误");
        }
    }

    @Override
    public PinStatusResponse getPinStatus(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.of("用户不存在");
        }

        // 判断是否设置了 PIN 码（pinHash 不为空）
        Boolean hasPin = StringUtils.hasText(user.getPinHash());

        // 获取隐私锁状态
        Boolean privacyLock = Boolean.TRUE.equals(user.getPrivacyLock());

        return new PinStatusResponse(hasPin, privacyLock);
    }

    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        String account = safeTrim(request.getAccount());

        User user = userMapper.selectOne(
                new LambdaQueryWrapper<User>()
                        .eq(User::getEmail, account)
                        .or()
                        .eq(User::getPhone, account)
        );

        if (user == null) {
            throw BusinessException.of("账号不存在");
        }

        String phone = safeTrim(user.getPhone());
        if (!StringUtils.hasText(phone)) {
            throw BusinessException.of("该账号未绑定手机号，暂不支持短信找回");
        }

        ensureSendInterval(phone, CODE_SCENE_RESET_PASSWORD);
        String code = generateCode();
        aliyunSmsSender.sendResetPasswordCode(phone, code);
        saveSmsCode(phone, CODE_SCENE_RESET_PASSWORD, code);
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String account = safeTrim(request.getAccount());

        // 1. 查询用户
        User user = userMapper.selectOne(
                new LambdaQueryWrapper<User>()
                        .eq(User::getEmail, account)
                        .or()
                        .eq(User::getPhone, account)
        );

        if (user == null) {
            throw BusinessException.of("账号不存在");
        }

        String phone = safeTrim(user.getPhone());
        if (!StringUtils.hasText(phone)) {
            throw BusinessException.of("该账号未绑定手机号，无法重置密码");
        }

        // 2. 验证验证码
        verifySmsCodeOrThrow(phone, CODE_SCENE_RESET_PASSWORD, request.getVerifyCode());

        // 3. 更新密码
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userMapper.updateById(user);

        // 4. 撤销该用户所有refresh token（强制重新登录）
        refreshTokenMapper.update(null,
                new LambdaUpdateWrapper<RefreshToken>()
                        .eq(RefreshToken::getUserId, user.getId())
                        .set(RefreshToken::getIsRevoked, true)
        );
    }

    @Override
    @Transactional
    public void updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw BusinessException.of("用户不存在");
        }

        // 更新基本信息
        if (StringUtils.hasText(request.getNickname())) {
            user.setNickname(request.getNickname());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio());
        }
        if (request.getGender() != null) {
            String normalizedGender = request.getGender().trim().toLowerCase(Locale.ROOT);
            if (!normalizedGender.isEmpty()) {
                if (!("secret".equals(normalizedGender)
                        || "male".equals(normalizedGender)
                        || "female".equals(normalizedGender))) {
                    throw BusinessException.of("性别参数不合法");
                }
                user.setGender(normalizedGender);
            }
        }
        if (request.getBirthday() != null) {
            String birthday = request.getBirthday().trim();
            if (birthday.isEmpty()) {
                user.setBirthday(null);
            } else {
                try {
                    LocalDate parsedBirthday = LocalDate.parse(birthday);
                    if (parsedBirthday.isAfter(LocalDate.now())) {
                        throw BusinessException.of("生日不能晚于今天");
                    }
                    user.setBirthday(parsedBirthday);
                } catch (DateTimeParseException e) {
                    throw BusinessException.of("生日格式错误，应为 yyyy-MM-dd");
                }
            }
        }

        // 更新邮箱（需检查唯一性）
        if (StringUtils.hasText(request.getEmail()) && !request.getEmail().equals(user.getEmail())) {
            Long count = userMapper.selectCount(
                    new LambdaQueryWrapper<User>()
                            .eq(User::getEmail, request.getEmail())
                            .ne(User::getId, userId)
            );
            if (count > 0) {
                throw BusinessException.of("该邮箱已被使用");
            }
            user.setEmail(request.getEmail());
        }

        // 更新手机号（需检查唯一性）
        if (StringUtils.hasText(request.getPhone()) && !request.getPhone().equals(user.getPhone())) {
            Long count = userMapper.selectCount(
                    new LambdaQueryWrapper<User>()
                            .eq(User::getPhone, request.getPhone())
                            .ne(User::getId, userId)
            );
            if (count > 0) {
                throw BusinessException.of("该手机号已被使用");
            }
            user.setPhone(request.getPhone());
        }

        // 修改密码
        if (StringUtils.hasText(request.getOldPassword()) && StringUtils.hasText(request.getNewPassword())) {
            if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
                throw BusinessException.of("原密码错误");
            }
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));

            // 撤销所有refresh token
            refreshTokenMapper.update(null,
                    new LambdaUpdateWrapper<RefreshToken>()
                            .eq(RefreshToken::getUserId, userId)
                            .set(RefreshToken::getIsRevoked, true)
            );
        }

        // 设置或修改隐私锁
        if (request.getPrivacyLock() != null) {
            user.setPrivacyLock(request.getPrivacyLock());
        }

        // 设置或修改PIN码
        if (StringUtils.hasText(request.getPin())) {
            if (!request.getPin().matches("^\\d{4,6}$")) {
                throw BusinessException.of("PIN码必须为4-6位数字");
            }
            user.setPinHash(passwordEncoder.encode(request.getPin()));
            user.setPrivacyLock(true); // 设置PIN时自动启用隐私锁
        }

        userMapper.updateById(user);
    }


    @Override
    public List<LoginSessionResponse> listLoginSessions(Long userId) {
        List<RefreshToken> tokenList;
        try {
            tokenList = refreshTokenMapper.selectList(
                    new LambdaQueryWrapper<RefreshToken>()
                            .eq(RefreshToken::getUserId, userId)
                            .orderByDesc(RefreshToken::getLastUsedAt)
                            .orderByDesc(RefreshToken::getCreatedAt)
            );
        } catch (Exception ex) {
            log.error("Query login sessions failed", ex);
            throw BusinessException.of("登录设备列表查询失败，请检查refresh_tokens表结构");
        }

        LocalDateTime now = LocalDateTime.now();
        Map<String, RefreshToken> latestByDevice = new LinkedHashMap<>();
        for (RefreshToken item : tokenList) {
            boolean expired = item.getExpireAt() != null && item.getExpireAt().isBefore(now);
            if (Boolean.TRUE.equals(item.getIsRevoked()) || expired) {
                continue;
            }
            String dedupKey = buildDeviceDedupKey(item);
            latestByDevice.putIfAbsent(dedupKey, item);
        }

        List<LoginSessionResponse> result = new ArrayList<>();
        for (RefreshToken item : latestByDevice.values()) {
            LoginSessionResponse dto = new LoginSessionResponse();
            dto.setId(item.getId());
            dto.setDeviceName(item.getDeviceName());
            dto.setDeviceType(item.getDeviceType());
            dto.setIpAddress(item.getIpAddress());
            dto.setUserAgent(item.getUserAgent());
            dto.setCreatedAt(item.getCreatedAt());
            dto.setLastUsedAt(item.getLastUsedAt());
            dto.setExpireAt(item.getExpireAt());
            result.add(dto);
        }

        return result;
    }

    @Override
    @Transactional
    public void revokeLoginSession(Long userId, Long sessionId) {
        RefreshToken token = refreshTokenMapper.selectById(sessionId);
        if (token == null || !userId.equals(token.getUserId())) {
            throw BusinessException.notFound("登录设备不存在");
        }

        if (Boolean.TRUE.equals(token.getIsRevoked())) {
            return;
        }

        token.setIsRevoked(true);
        refreshTokenMapper.updateById(token);
    }

    @Override
    @Transactional
    public void revokeAllLoginSessions(Long userId) {
        refreshTokenMapper.update(null,
                new LambdaUpdateWrapper<RefreshToken>()
                        .eq(RefreshToken::getUserId, userId)
                        .eq(RefreshToken::getIsRevoked, false)
                        .set(RefreshToken::getIsRevoked, true)
        );
    }

    private TokenResponse buildTokenResponse(User user, HttpServletRequest httpRequest) {
        String role = resolveRole(user);
        String accessToken = jwtUtil.generateAccessToken(user.getId(), role);
        String refreshToken = jwtUtil.generateRefreshToken(user.getId());

        // 保存refresh token到数据库
        if (httpRequest != null) {
            saveRefreshToken(user.getId(), refreshToken, httpRequest);
        }

        return new TokenResponse(accessToken, refreshToken, user.getId(),
                role, user.getNickname(), user.getAvatarUrl());
    }

    private String resolveRole(User user) {
        if (user == null || !StringUtils.hasText(user.getRole())) {
            return "USER";
        }
        return user.getRole().toUpperCase();
    }

    private void saveRefreshToken(Long userId, String token, HttpServletRequest httpRequest) {
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUserId(userId);
        refreshToken.setTokenHash(hashToken(token));
        refreshToken.setIsRevoked(false);

        // 计算过期时间（从JWT配置中获取，这里简化为30天）
        refreshToken.setExpireAt(LocalDateTime.now().plusDays(30));

        // 提取设备信息
        if (httpRequest != null) {
            String userAgent = httpRequest.getHeader("User-Agent");
            refreshToken.setUserAgent(userAgent);
            refreshToken.setIpAddress(getClientIp(httpRequest));
            refreshToken.setDeviceType(parseDeviceType(userAgent));
            refreshToken.setDeviceName(parseDeviceName(userAgent));
        }

        refreshTokenMapper.insert(refreshToken);
    }

    private void checkAllowRegister() {
        try {
            AdminSystemSettings settings = adminSystemSettingsMapper.selectById(1L);
            if (settings != null && Boolean.FALSE.equals(settings.getAllowRegister())) {
                throw BusinessException.of("当前系统已关闭新用户注册");
            }
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Load admin_system_settings failed, fallback allow register", ex);
        }
    }

    private void ensureSendInterval(String phone, String scene) {
        SmsVerificationCode latest = smsVerificationCodeMapper.selectOne(
                new LambdaQueryWrapper<SmsVerificationCode>()
                        .eq(SmsVerificationCode::getPhone, phone)
                        .eq(SmsVerificationCode::getScene, scene)
                        .orderByDesc(SmsVerificationCode::getCreatedAt)
                        .last("LIMIT 1")
        );

        if (latest != null && latest.getCreatedAt() != null
                && latest.getCreatedAt().plusSeconds(SEND_INTERVAL_SECONDS).isAfter(LocalDateTime.now())) {
            throw BusinessException.of("发送过于频繁，请稍后再试");
        }

        Long todayCount = smsVerificationCodeMapper.selectCount(
                new LambdaQueryWrapper<SmsVerificationCode>()
                        .eq(SmsVerificationCode::getPhone, phone)
                        .ge(SmsVerificationCode::getCreatedAt, LocalDate.now().atStartOfDay())
        );
        if (todayCount != null && todayCount >= DAILY_SEND_LIMIT) {
            throw BusinessException.of("今日验证码发送次数已达上限");
        }
    }

    private void saveSmsCode(String phone, String scene, String code) {
        // 作废旧验证码
        smsVerificationCodeMapper.update(null,
                new LambdaUpdateWrapper<SmsVerificationCode>()
                        .eq(SmsVerificationCode::getPhone, phone)
                        .eq(SmsVerificationCode::getScene, scene)
                        .eq(SmsVerificationCode::getUsed, false)
                        .set(SmsVerificationCode::getUsed, true)
        );

        SmsVerificationCode item = new SmsVerificationCode();
        item.setPhone(phone);
        item.setScene(scene);
        item.setCode(code);
        item.setUsed(false);
        item.setExpireAt(LocalDateTime.now().plusMinutes(CODE_EXPIRE_MINUTES));
        smsVerificationCodeMapper.insert(item);
    }

    private void verifySmsCodeOrThrow(String phone, String scene, String code) {
        SmsVerificationCode item = smsVerificationCodeMapper.selectOne(
                new LambdaQueryWrapper<SmsVerificationCode>()
                        .eq(SmsVerificationCode::getPhone, phone)
                        .eq(SmsVerificationCode::getScene, scene)
                        .eq(SmsVerificationCode::getUsed, false)
                        .orderByDesc(SmsVerificationCode::getCreatedAt)
                        .last("LIMIT 1")
        );

        if (item == null) {
            throw BusinessException.of("验证码不存在，请先获取验证码");
        }
        if (item.getExpireAt() == null || item.getExpireAt().isBefore(LocalDateTime.now())) {
            throw BusinessException.of("验证码已过期，请重新获取");
        }
        int failCount = item.getFailCount() == null ? 0 : item.getFailCount();
        if (failCount >= MAX_VERIFY_FAILS) {
            throw BusinessException.of("验证码错误次数过多，请重新获取");
        }
        if (!StringUtils.hasText(code) || !code.trim().equals(item.getCode())) {
            increaseSmsFailCount(item.getId());
            throw BusinessException.of("验证码错误");
        }

        item.setUsed(true);
        smsVerificationCodeMapper.updateById(item);
    }

    private void increaseSmsFailCount(Long codeId) {
        // 独立事务提交：外层注册/重置密码事务因“验证码错误”回滚时，计数仍然保留
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        tx.executeWithoutResult(status -> smsVerificationCodeMapper.update(null,
                new LambdaUpdateWrapper<SmsVerificationCode>()
                        .eq(SmsVerificationCode::getId, codeId)
                        .setSql("fail_count = fail_count + 1")));
    }

    private String generateCode() {
        int value = ThreadLocalRandom.current().nextInt(100000, 1000000);
        return String.valueOf(value);
    }

    private String safeTrim(String value) {
        return value == null ? null : value.trim();
    }

    private String hashToken(String token) {
        return DigestUtils.md5DigestAsHex(token.getBytes(StandardCharsets.UTF_8));
    }

    private String buildDeviceDedupKey(RefreshToken token) {
        String deviceName = normalizeDeviceField(token.getDeviceName());
        String deviceType = normalizeDeviceField(token.getDeviceType());
        String userAgent = normalizeDeviceField(token.getUserAgent());
        String ipAddress = normalizeDeviceField(token.getIpAddress());

        String key = deviceName + "|" + deviceType + "|" + userAgent;
        if ("unknown|unknown|unknown".equals(key)) {
            return key + "|" + ipAddress;
        }
        return key;
    }

    private String normalizeDeviceField(String value) {
        if (!StringUtils.hasText(value)) {
            return "unknown";
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private String getClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        return ip;
    }

    private String parseDeviceType(String userAgent) {
        if (userAgent == null) return "unknown";
        userAgent = userAgent.toLowerCase();
        if (userAgent.contains("mobile") || userAgent.contains("android") || userAgent.contains("iphone")) {
            return "mobile";
        } else if (userAgent.contains("electron")) {
            return "desktop";
        } else {
            return "web";
        }
    }

    private String parseDeviceName(String userAgent) {
        if (userAgent == null) return "Unknown Device";
        if (userAgent.contains("iPhone")) return "iPhone";
        if (userAgent.contains("iPad")) return "iPad";
        if (userAgent.contains("Android")) return "Android";
        if (userAgent.contains("Windows")) return "Windows";
        if (userAgent.contains("Mac")) return "Mac";
        return "Unknown Device";
    }
}
