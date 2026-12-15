import { api } from './api';
import { SearchRequest, SearchResult, PageResult } from '../types/diary.types';

class SearchService {
  /**
   * 搜索日记
   */
  async search(params: SearchRequest): Promise<PageResult<SearchResult>> {
    const response = await api.get('/search', { params });
    return response.data.data;
  }
}

export default new SearchService();
