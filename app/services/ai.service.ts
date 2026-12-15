import { api } from './api';
import {
  PolishResponse,
  EmotionResponse,
  TagSuggestResponse,
  SummaryResponse,
  ChatResponse,
  ChatMessage,
} from '../types/diary.types';

class AIService {
  /**
   * AI 润色日记
   */
  async polishDiary(
    content: string,
    style: string,
    level: string
  ): Promise<PolishResponse> {
    const response = await api.post('/ai/polish', { content, style, level });
    return response.data.data;
  }

  /**
   * AI 情绪分析
   */
  async analyzeEmotion(content: string): Promise<EmotionResponse> {
    const response = await api.post('/ai/emotion', { content });
    return response.data.data;
  }

  /**
   * AI 标签推荐
   */
  async suggestTags(
    content: string,
    existingTags: string[]
  ): Promise<TagSuggestResponse> {
    const response = await api.post('/ai/tag-suggest', { 
      content, 
      existingTags 
    });
    return response.data.data;
  }

  /**
   * 生成周期总结
   */
  async generateSummary(
    periodType: string,
    periodKey: string,
    forceRegenerate = false
  ): Promise<SummaryResponse> {
    const response = await api.post('/ai/summary', { 
      periodType, 
      periodKey, 
      forceRegenerate 
    });
    return response.data.data;
  }

  /**
   * AI 对话
   */
  async chatWithAI(
    message: string,
    history: ChatMessage[]
  ): Promise<ChatResponse> {
    const response = await api.post('/ai/chat', { message, history });
    return response.data.data;
  }

  /**
   * 导出日记（返回下载URL）
   */
  exportDiaries(
    format: 'txt' | 'pdf',
    startDate?: string,
    endDate?: string
  ): string {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const baseUrl = api.defaults.baseURL || '';
    return `${baseUrl}/export/${format}?${params.toString()}`;
  }
}

export default new AIService();
