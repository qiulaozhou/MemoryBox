import { api } from './api';
import { StatsOverview } from '../types/diary.types';

class StatsService {
  /**
   * 获取统计概览
   */
  async getStatsOverview(): Promise<StatsOverview> {
    const response = await api.get('/stats/overview');
    return response.data.data;
  }
}

export default new StatsService();
