package com.memorybox.module.auth.controller;

import com.memorybox.common.result.Result;
import com.memorybox.common.util.SecurityUtil;
import com.memorybox.module.auth.dto.*;
import com.memorybox.module.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/send-register-code")
    public Result<Void> sendRegisterCode(@Valid @RequestBody SendRegisterCodeRequest request) {
        authService.sendRegisterCode(request);
        return Result.success("验证码已发送，请注意查收");
    }

    @PostMapping("/register")
    public Result<TokenResponse> register(@Valid @RequestBody RegisterRequest request,
                                          HttpServletRequest httpRequest) {
        return Result.success(authService.register(request, httpRequest));
    }

    @PostMapping("/login")
    public Result<TokenResponse> login(@Valid @RequestBody LoginRequest request,
                                       HttpServletRequest httpRequest) {
        return Result.success(authService.login(request, httpRequest));
    }

    @PostMapping("/refresh")
    public Result<TokenResponse> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        return Result.success(authService.refreshToken(request));
    }

    @PostMapping("/logout")
    public Result<Void> logout(@RequestHeader("Authorization") String authorization) {
        String token = authorization.replace("Bearer ", "");
        Long userId = SecurityUtil.requireCurrentUserId();

        authService.logout(userId, token);
        return Result.success("退出成功");
    }

    @PostMapping("/verify-pin")
    public Result<VerifyPinResponse> verifyPin(@Valid @RequestBody VerifyPinRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(authService.verifyPin(userId, request));
    }

    @GetMapping("/pin/status")
    public Result<PinStatusResponse> getPinStatus() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(authService.getPinStatus(userId));
    }

    @PostMapping("/forgot-password")
    public Result<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return Result.success("验证码已发送，请查收");
    }

    @PostMapping("/reset-password")
    public Result<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return Result.success("密码重置成功");
    }

    @PutMapping("/profile")
    public Result<Void> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        Long userId = SecurityUtil.requireCurrentUserId();
        authService.updateProfile(userId, request);
        return Result.success("个人信息更新成功");
    }

    @GetMapping("/sessions")
    public Result<List<LoginSessionResponse>> listLoginSessions() {
        Long userId = SecurityUtil.requireCurrentUserId();
        return Result.success(authService.listLoginSessions(userId));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public Result<Void> revokeLoginSession(@PathVariable Long sessionId) {
        Long userId = SecurityUtil.requireCurrentUserId();
        authService.revokeLoginSession(userId, sessionId);
        return Result.success("设备已下线");
    }

    @DeleteMapping("/sessions")
    public Result<Void> revokeAllLoginSessions() {
        Long userId = SecurityUtil.requireCurrentUserId();
        authService.revokeAllLoginSessions(userId);
        return Result.success("已下线全部设备");
    }
}
