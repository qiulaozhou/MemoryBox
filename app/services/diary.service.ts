import { api } from './api';
import {
  DiaryResponse,
  CreateDiaryRequest,
  UpdateDiaryRequest,
  DiaryListParams,
} from '../types/diary.types';

class DiaryService {
  /**
   * 创建日记
   */
  async createDiary(data: CreateDiaryRequest): Promise<DiaryResponse> {
    const response = await api.post('/diaries', data);
    return response.data.data;
  }

  /**
   * 获取日记详情
   */
  async getDiaryById(id: number): Promise<DiaryResponse> {
    const response = await api.get(`/diaries/${id}`);
    return response.data.data;
  }

  /**
   * 获取日记列表（分页）
   */
  async getDiaryList(params: DiaryListParams = {}) {
    const response = await api.get('/diaries', { params });
    return response.data.data;
  }

  /**
   * 更新日记
   */
  async updateDiary(id: number, data: UpdateDiaryRequest): Promise<DiaryResponse> {
    const response = await api.put(`/diaries/${id}`, data);
    return response.data.data;
  }

  /**
   * 删除日记（软删除）
   */
  async deleteDiary(id: number): Promise<void> {
    await api.delete(`/diaries/${id}`);
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(id: number): Promise<void> {
    await api.post(`/diaries/${id}/favorite`);
  }

  /**
   * 添加收藏
   */
  async addFavorite(id: number): Promise<void> {
    await api.post(`/diaries/${id}/favorite`);
  }

  /**
   * 取消收藏
   */
  async deleteFavorite(id: number): Promise<void> {
    await api.delete(`/diaries/${id}/favorite`);
  }

  /**
   * 时间轴游标分页（首页主接口）
   */
  async getTimeline(params: {
    cursorDate?: string;
    cursorId?: number;
    size?: number;
  }) {
    const response = await api.get('/diaries/timeline', { params });
    return response.data.data;
  }

  /**
   * 那年今日
   */
  async getOnThisDay(month: number, day: number): Promise<DiaryResponse[]> {
    const response = await api.get('/diaries/on-this-day', { 
      params: { month, day } 
    });
    return response.data.data;
  }

  /**
   * 回收站列表
   */
  async getTrashList(page = 1, size = 20) {
    const response = await api.get('/diaries/trash', { 
      params: { page, size } 
    });
    return response.data.data;
  }

  /**
   * 恢复日记
   */
  async restoreDiary(id: number): Promise<void> {
    await api.post(`/diaries/${id}/restore`);
  }

  /**
   * 永久删除日记
   */
  async permanentlyDeleteDiary(id: number): Promise<void> {
    await api.delete(`/diaries/${id}/permanent`);
  }

  /**
   * 收藏列表
   */
  async getFavoriteList(page = 1, size = 20) {
    const response = await api.get('/diaries/favorites', { 
      params: { page, size } 
    });
    return response.data.data;
  }
}

export default new DiaryService();
