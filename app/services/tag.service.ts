import { api } from './api';
import { TagResponse, CreateTagRequest, UpdateTagRequest } from '../types/diary.types';

class TagService {
  /**
   * 创建标签
   */
  async createTag(data: CreateTagRequest): Promise<TagResponse> {
    const response = await api.post('/tags', data);
    return response.data.data;
  }

  /**
   * 获取所有标签
   */
  async getUserTags(): Promise<TagResponse[]> {
    const response = await api.get('/tags');
    return response.data.data;
  }

  /**
   * 更新标签
   */
  async updateTag(id: number, data: UpdateTagRequest): Promise<TagResponse> {
    const response = await api.put(`/tags/${id}`, data);
    return response.data.data;
  }

  /**
   * 删除标签
   */
  async deleteTag(id: number): Promise<void> {
    await api.delete(`/tags/${id}`);
  }
}

export default new TagService();
