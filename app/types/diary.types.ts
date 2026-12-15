export interface DiaryImage {
  id: number;
  url: string;
  thumbnailUrl?: string;
  originalName: string;
  fileSize: number;
  width?: number;
  height?: number;
  sortOrder: number;
}

export interface TagResponse {
  id: number;
  name: string;
  color: string;
  icon?: string;
  sortOrder: number;
  isPreset: boolean;
  diaryCount?: number;
}

export interface DiaryResponse {
  id: number;
  title?: string;
  content: string;
  diaryDate: string;
  mood?: string;
  weather?: string;
  locationCity?: string;
  locationLat?: number;
  locationLng?: number;
  wordCount: number;
  isPrivate: boolean;
  isFavorited: boolean;
  isEncrypted: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  images: DiaryImage[];
  tags: TagResponse[];
}

export interface CreateDiaryRequest {
  title?: string;
  content: string;
  diaryDate: string;
  mood?: string;
  weather?: string;
  locationCity?: string;
  locationLat?: number;
  locationLng?: number;
  isPrivate?: boolean;
  isEncrypted?: boolean;
  tagIds?: number[];
  imageUrls?: string[];
}

export interface UpdateDiaryRequest {
  title?: string;
  content?: string;
  diaryDate?: string;
  mood?: string;
  weather?: string;
  locationCity?: string;
  locationLat?: number;
  locationLng?: number;
  isPrivate?: boolean;
  isFavorited?: boolean;
  isEncrypted?: boolean;
  tagIds?: number[];
  imageUrls?: string[];
}

export interface DiaryListParams {
  page?: number;
  size?: number;
  startDate?: string;
  endDate?: string;
  mood?: string;
  tagId?: number;
  isFavorited?: boolean;
  keyword?: string;
  orderBy?: 'diary_date' | 'created_at' | 'updated_at';
  orderDir?: 'asc' | 'desc';
}

export interface CreateTagRequest {
  name: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}

export interface UpdateTagRequest {
  name?: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}

export interface UploadResponse {
  url: string;
  fileName: string;
  fileSize: number;
}

// ─── 通用响应 ───────────────────────────────────────
export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export interface PageResult<T> {
  records: T[];
  total: number;
  size: number;
  current: number;
}

export interface CursorPageResult<T> {
  records: T[];
  hasMore: boolean;
  nextCursorDate: string | null;
  nextCursorId: number | null;
}

// ─── 用户 ───────────────────────────────────────────
export interface User {
  id: number;
  email: string;
  phone: string;
  nickname: string;
  avatarUrl: string | null;
  bio: string | null;
  gender?: 'secret' | 'male' | 'female';
  birthday?: string;
  privacyLock: boolean;
  createdAt: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  nickname: string;
  avatarUrl: string | null;
}

export interface UserSettings {
  notifyOnThisDay: boolean;
  notifyWriteReminder: boolean;
  remindTime: string;
  defaultPrivate: boolean;
  encryptContent: boolean;
  theme: string;
  language: string;
  aiPolishStyle: string;
  aiPolishLevel: string;
  aiEmotionAuto: boolean;
  aiTagSuggest: boolean;
}

// ─── 日记（类型别名，兼容性） ───────────────────────
export type Diary = DiaryResponse;

export type Mood =
  | 'happy' | 'calm' | 'moved' | 'sad' | 'annoyed'
  | 'excited' | 'tired' | 'thinking' | 'anxious' | 'bliss';

export const MOOD_MAP: Record<Mood, { emoji: string; label: string }> = {
  happy:    { emoji: '😊', label: '快乐' },
  calm:     { emoji: '😌', label: '平静' },
  moved:    { emoji: '🥺', label: '感动' },
  sad:      { emoji: '😢', label: '难过' },
  annoyed:  { emoji: '😤', label: '烦躁' },
  excited:  { emoji: '🤩', label: '兴奋' },
  tired:    { emoji: '😴', label: '疲惫' },
  thinking: { emoji: '🤔', label: '思考' },
  anxious:  { emoji: '😰', label: '焦虑' },
  bliss:    { emoji: '🥰', label: '幸福' },
};

export type Tag = TagResponse;

// ─── 搜索 ───────────────────────────────────────────
export interface SearchRequest {
  keyword?: string;
  tagIds?: number[];
  mood?: string;
  startDate?: string;
  endDate?: string;
  isFavorited?: boolean;
  page?: number;
  size?: number;
}

export interface SearchResult extends DiaryResponse {
  highlightTitle: string | null;
  highlightContent: string | null;
}

// ─── 统计 ───────────────────────────────────────────
export interface HeatmapItem {
  date: string;
  count: number;
}

export interface StatsOverview {
  totalDiaries: number;
  totalWords: number;
  totalImages: number;
  currentStreakDays: number;
  maxStreakDays: number;
  lastDiaryDate: string | null;
  moodDistribution: Record<string, number>;
  weeklyHeatmap: HeatmapItem[];
}

// ─── AI ─────────────────────────────────────────────
export interface PolishResponse {
  original: string;
  polished: string;
}

export interface EmotionResponse {
  mood: Mood;
  confidence: number;
}

export interface TagSuggestResponse {
  recommended: string[];
  newSuggestions: string[];
}

export interface SummaryKeyEvent {
  date: string;
  title: string;
  mood: string;
  diaryId: number;
}

export interface SummaryResponse {
  narrative: string;
  keyEvents: SummaryKeyEvent[];
  moodDistribution: Record<string, number>;
  totalCount: number;
  periodKey: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface RelatedDiary {
  id: number;
  title: string;
  diaryDate: string;
  mood: string;
  snippet: string;
}

export interface ChatResponse {
  answer: string;
  relatedDiaries: RelatedDiary[];
}
