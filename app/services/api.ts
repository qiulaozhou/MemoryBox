import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth.store';

// API 基础地址：在 app/.env 中设置 EXPO_PUBLIC_API_BASE_URL（参考 .env.example）
// - Android 模拟器: http://10.0.2.2:8081/api/v1
// - iOS 模拟器:     http://localhost:8081/api/v1
// - 真机（同 WiFi）: http://你的电脑IP:8081/api/v1
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (__DEV__ ? 'http://10.0.2.2:8081/api/v1' : 'https://api.memorybox.com/api/v1');

// 开发时打印请求地址，便于排查
if (__DEV__) {
  console.log('[API] baseURL:', API_BASE_URL);
}

// 创建 Axios 实例
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器：自动添加 JWT Token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { accessToken } = useAuthStore.getState();
    
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    
    // 只在开发环境打印路径，不打印请求体（含密码、PIN）
    if (__DEV__) {
      console.log('[API] 请求:', config.method?.toUpperCase(), config.url);
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// 响应拦截器：自动刷新 Token
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // 不打印响应体（含 token 与日记内容）
    if (__DEV__) {
      console.log('[API] 响应:', response.status, response.config.url);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    
    // 如果是 401 且还没重试过，尝试刷新 token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const { refreshToken, setTokens, logout } = useAuthStore.getState();
        
        if (!refreshToken) {
          logout();
          return Promise.reject(error);
        }
        
        // 调用刷新 token 接口
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });
        
        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data;
        
        // 更新 token
        setTokens(newAccessToken, newRefreshToken || refreshToken);
        
        // 重试原请求
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return api(originalRequest);
        
      } catch (refreshError) {
        // 刷新失败，登出用户
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// 统一的响应数据类型
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

// 辅助函数：提取响应数据
export const unwrapResponse = <T>(response: AxiosResponse<ApiResponse<T>>): T => {
  return response.data.data;
};
