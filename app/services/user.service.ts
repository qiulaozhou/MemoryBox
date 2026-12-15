import { api } from './api';
import { User, UserSettings } from '../types/diary.types';

class UserService {
  /**
   * 获取用户资料
   */
  async getProfile(): Promise<User> {
    const response = await api.get('/user/profile');
    return response.data.data;
  }

  /**
   * 获取用户设置
   */
  async getSettings(): Promise<UserSettings> {
    const response = await api.get('/user/settings');
    return response.data.data;
  }

  /**
   * 更新用户设置
   */
  async updateSettings(data: Partial<UserSettings>): Promise<void> {
    await api.put('/user/settings', data);
  }

  /**
   * 更新头像
   */
  async updateAvatar(avatarUrl: string): Promise<void> {
    await api.put('/user/avatar', { avatarUrl });
  }
}

export default new UserService();
