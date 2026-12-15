import { api, unwrapResponse, ApiResponse } from './api';

// ========== 类型定义 ==========

export interface RegisterRequest {
  email?: string;
  phone?: string;
  verifyCode?: string;
  password: string;
  nickname?: string;
}

export interface LoginRequest {
  account: string; // 邮箱或手机号
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  nickname: string;
  avatarUrl?: string;
}

export interface VerifyPinRequest {
  pin: string;
}

export interface VerifyPinResponse {
  verified: boolean;
  message: string;
}

export interface UpdateProfileRequest {
  nickname?: string;
  avatarUrl?: string;
  bio?: string;
  email?: string;
  phone?: string;
  oldPassword?: string;
  newPassword?: string;
  privacyLock?: boolean;
  pin?: string;
}

// ========== API 接口 ==========

export const authService = {
  /**
   * 发送注册验证码（手机号）
   */
  sendRegisterCode: async (phone: string): Promise<void> => {
    await api.post('/auth/send-register-code', { phone });
  },

  /**
   * 用户注册
   */
  register: async (data: RegisterRequest): Promise<TokenResponse> => {
    const response = await api.post<ApiResponse<TokenResponse>>('/auth/register', data);
    return unwrapResponse(response);
  },

  /**
   * 用户登录
   */
  login: async (data: LoginRequest): Promise<TokenResponse> => {
    const response = await api.post<ApiResponse<TokenResponse>>('/auth/login', data);
    return unwrapResponse(response);
  },

  /**
   * 刷新 Access Token
   */
  refreshToken: async (refreshToken: string): Promise<TokenResponse> => {
    const response = await api.post<ApiResponse<TokenResponse>>('/auth/refresh', {
      refreshToken,
    });
    return unwrapResponse(response);
  },

  /**
   * 登出
   */
  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  /**
   * 验证隐私锁 PIN 码
   */
  verifyPin: async (data: VerifyPinRequest): Promise<VerifyPinResponse> => {
    const response = await api.post<ApiResponse<VerifyPinResponse>>('/auth/verify-pin', data);
    return unwrapResponse(response);
  },

  /** 查询隐私锁状态（以服务端为准） */
  getPinStatus: async (): Promise<{ hasPin: boolean; privacyLock: boolean }> => {
    const response = await api.get<ApiResponse<{ hasPin: boolean; privacyLock: boolean }>>('/auth/pin/status');
    return unwrapResponse(response);
  },

  /**
   * 修改个人信息
   */
  updateProfile: async (data: UpdateProfileRequest): Promise<void> => {
    await api.put('/auth/profile', data);
  },

  /**
   * 忘记密码：发送重置验证码
   */
  forgotPassword: async (account: string): Promise<void> => {
    await api.post('/auth/forgot-password', { account });
  },

  /**
   * 重置密码
   */
  resetPassword: async (data: {
    account: string;
    verifyCode: string;
    newPassword: string;
  }): Promise<void> => {
    await api.post('/auth/reset-password', data);
  },
};
