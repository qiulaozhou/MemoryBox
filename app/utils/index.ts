import { format, getISOWeek, getYear } from 'date-fns';
import { Mood } from '../types/diary.types';

/**
 * 格式化日期显示
 */
export const formatDate = (date: string, fmt = 'yyyy年MM月dd日'): string => {
  try {
    return format(new Date(date), fmt);
  } catch (error) {
    return date;
  }
};

/**
 * 获取今天的周期Key
 */
export const getCurrentPeriodKey = (type: 'week' | 'month' | 'year'): string => {
  const now = new Date();
  if (type === 'week') {
    const week = getISOWeek(now);
    const year = getYear(now);
    return `${year}-W${String(week).padStart(2, '0')}`;
  }
  if (type === 'month') {
    return format(now, 'yyyy-MM');
  }
  return String(getYear(now));
};

/**
 * 心情emoji快捷获取
 */
export const getMoodEmoji = (mood: string | null): string => {
  const map: Record<string, string> = {
    happy: '😊',
    calm: '😌',
    moved: '🥺',
    sad: '😢',
    annoyed: '😤',
    excited: '🤩',
    tired: '😴',
    thinking: '🤔',
    anxious: '😰',
    bliss: '🥰',
  };
  return mood ? (map[mood] || '📝') : '📝';
};

/**
 * 截取正文摘要
 */
export const getSnippet = (content: string | null, len = 60): string => {
  if (!content) return '';
  return content.length > len ? content.slice(0, len) + '…' : content;
};

/**
 * 主题色（复古风格）
 */
export const COLORS = {
  primary: '#C4872A',
  primaryLight: '#F5E6C8',
  background: '#FAF7F2',
  card: '#FFFFFF',
  border: '#E8DDD0',
  textPrimary: '#2C2420',
  textSecondary: '#8A7A6A',
  textMuted: '#B0A090',
  danger: '#E53935',
  success: '#43A047',
};
