import { create } from 'zustand';
import { DiaryResponse, DiaryListParams } from '../types/diary.types';

interface DiaryState {
  diaries: DiaryResponse[];
  currentDiary: DiaryResponse | null;
  total: number;
  currentPage: number;
  pageSize: number;
  loading: boolean;
  error: string | null;
  
  // 时间轴游标分页
  timelineList: DiaryResponse[];
  hasMore: boolean;
  nextCursorDate: string | null;
  nextCursorId: number | null;

  // Actions
  setDiaries: (diaries: DiaryResponse[], total: number) => void;
  addDiary: (diary: DiaryResponse) => void;
  updateDiary: (diary: DiaryResponse) => void;
  removeDiary: (diaryId: number) => void;
  setCurrentDiary: (diary: DiaryResponse | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPage: (page: number) => void;
  clearDiaries: () => void;
  
  // 时间轴相关
  setTimeline: (list: DiaryResponse[], hasMore: boolean,
    nextCursorDate: string | null, nextCursorId: number | null) => void;
  appendTimeline: (list: DiaryResponse[], hasMore: boolean,
    nextCursorDate: string | null, nextCursorId: number | null) => void;
  resetTimeline: () => void;
  updateDiaryInList: (diary: DiaryResponse) => void;
  removeDiaryFromList: (id: number) => void;
}

export const useDiaryStore = create<DiaryState>((set) => ({
  diaries: [],
  currentDiary: null,
  total: 0,
  currentPage: 1,
  pageSize: 20,
  loading: false,
  error: null,
  
  timelineList: [],
  hasMore: true,
  nextCursorDate: null,
  nextCursorId: null,

  setDiaries: (diaries, total) => set({ diaries, total }),

  addDiary: (diary) =>
    set((state) => ({
      diaries: [diary, ...state.diaries],
      total: state.total + 1,
    })),

  updateDiary: (diary) =>
    set((state) => ({
      diaries: state.diaries.map((d) => (d.id === diary.id ? diary : d)),
      currentDiary: state.currentDiary?.id === diary.id ? diary : state.currentDiary,
    })),

  removeDiary: (diaryId) =>
    set((state) => ({
      diaries: state.diaries.filter((d) => d.id !== diaryId),
      total: state.total - 1,
      currentDiary: state.currentDiary?.id === diaryId ? null : state.currentDiary,
    })),

  setCurrentDiary: (diary) => set({ currentDiary: diary }),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error }),

  setPage: (page) => set({ currentPage: page }),

  clearDiaries: () =>
    set({
      diaries: [],
      currentDiary: null,
      total: 0,
      currentPage: 1,
      loading: false,
      error: null,
    }),

  setTimeline: (list, hasMore, nextCursorDate, nextCursorId) =>
    set({ timelineList: list, hasMore, nextCursorDate, nextCursorId }),

  appendTimeline: (list, hasMore, nextCursorDate, nextCursorId) =>
    set((state) => {
      const existingIds = new Set(state.timelineList.map(d => d.id));
      const filtered = list.filter(d => !existingIds.has(d.id));
      return {
        timelineList: [...state.timelineList, ...filtered],
        hasMore,
        nextCursorDate,
        nextCursorId,
      };
    }),

  resetTimeline: () =>
    set({
      timelineList: [],
      hasMore: true,
      nextCursorDate: null,
      nextCursorId: null,
    }),

  updateDiaryInList: (diary) =>
    set((state) => ({
      timelineList: state.timelineList.map((d) => (d.id === diary.id ? diary : d)),
    })),

  removeDiaryFromList: (id) =>
    set((state) => ({
      timelineList: state.timelineList.filter((d) => d.id !== id),
    })),
}));
