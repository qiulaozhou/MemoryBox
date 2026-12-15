package com.memorybox.module.auth.service;

import com.memorybox.module.auth.dto.*;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;

public interface AuthService {
    void sendRegisterCode(SendRegisterCodeRequest request);

    TokenResponse register(RegisterRequest request, HttpServletRequest httpRequest);

    TokenResponse login(LoginRequest request, HttpServletRequest httpRequest);

    TokenResponse refreshToken(RefreshTokenRequest request);

    void logout(Long userId, String accessToken);

    VerifyPinResponse verifyPin(Long userId, VerifyPinRequest request);

    PinStatusResponse getPinStatus(Long userId);

    void forgotPassword(ForgotPasswordRequest request);

    void resetPassword(ResetPasswordRequest request);

    void updateProfile(Long userId, UpdateProfileRequest request);

    List<LoginSessionResponse> listLoginSessions(Long userId);

    void revokeLoginSession(Long userId, Long sessionId);

    void revokeAllLoginSessions(Long userId);
}
