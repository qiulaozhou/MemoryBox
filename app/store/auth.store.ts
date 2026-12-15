import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

// 使用 expo-secure-store 替代 MMKV（更适合 Expo 项目）
const storage = {
  setItem: async (key: string, value: string) => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('Storage setItem error:', error);
    }
  },
  getItem: async (key: string) => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error('Storage getItem error:', error);
      return null;
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Storage removeItem error:', error);
    }
  },
};

import { User, UserSettings } from '../types/diary.types';

interface AuthState {
  // 状态
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  settings: UserSettings | null;
  isAuthenticated: boolean;
  isPinLocked: boolean;
  hydrated: boolean; // restoreSession 是否已完成

  // 操作
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  setSettings: (settings: UserSettings) => void;
  login: (accessToken: string, refreshToken: string, user: User) => void;
  logout: () => void;
  lockWithPin: () => void;
  unlockPin: () => void;
  restoreSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  settings: null,
  isAuthenticated: false,
  isPinLocked: false,
  hydrated: false,

  setTokens: (accessToken, refreshToken) => {
    storage.setItem('accessToken', accessToken);
    storage.setItem('refreshToken', refreshToken);
    set({ accessToken, refreshToken });
  },

  setUser: (user) => {
    storage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  setSettings: (settings) => {
    storage.setItem('settings', JSON.stringify(settings));
    set({ settings });
  },

  login: (accessToken, refreshToken, user) => {
    storage.setItem('accessToken', accessToken);
    storage.setItem('refreshToken', refreshToken);
    storage.setItem('user', JSON.stringify(user));
    
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
      // 如果用户启用了隐私锁，登录后需要验证PIN
      isPinLocked: user.privacyLock,
    });
  },

  logout: () => {
    storage.removeItem('accessToken');
    storage.removeItem('refreshToken');
    storage.removeItem('user');
    storage.removeItem('settings');
    
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      settings: null,
      isAuthenticated: false,
      isPinLocked: false,
    });
  },

  lockWithPin: () => {
    set({ isPinLocked: true });
  },

  unlockPin: () => {
    set({ isPinLocked: false });
  },

  restoreSession: async () => {
    try {
      const accessToken = await storage.getItem('accessToken');
      const refreshToken = await storage.getItem('refreshToken');
      const userStr = await storage.getItem('user');
      const settingsStr = await storage.getItem('settings');
      
      if (accessToken && refreshToken && userStr) {
        const user = JSON.parse(userStr);
        const settings = settingsStr ? JSON.parse(settingsStr) : null;
        set({
          accessToken,
          refreshToken,
          user,
          settings,
          isAuthenticated: true,
          isPinLocked: user.privacyLock,
        });
      }
    } catch (error) {
      console.error('Failed to restore session:', error);
    } finally {
      set({ hydrated: true });
    }
  },
}));
