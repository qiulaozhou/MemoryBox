import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import aiService from '../../services/ai.service';
import { SummaryResponse, MOOD_MAP } from '../../types/diary.types';

dayjs.extend(isoWeek);

type PeriodType = 'week' | 'month' | 'year';

export default function SummaryScreen() {
  const router = useRouter();

  const [periodType, setPeriodType] = useState<PeriodType>('week');
  const [loading, setLoading] = useState(false);
  const [summaryData, setSummaryData] = useState<SummaryResponse | null>(null);

  const getPeriodKey = (type: PeriodType): string => {
    switch (type) {
      case 'week':
        return `${dayjs().year()}-W${String(dayjs().isoWeek()).padStart(2, '0')}`;
      case 'month':
        return dayjs().format('YYYY-MM');
      case 'year':
        return dayjs().format('YYYY');
    }
  };

  const getPeriodLabel = (type: PeriodType): string => {
    switch (type) {
      case 'week':
        return '本周';
      case 'month':
        return '本月';
      case 'year':
        return '本年';
    }
  };

  const handleGenerate = async (forceRegenerate = false) => {
    try {
      setLoading(true);
      const periodKey = getPeriodKey(periodType);
      const result = await aiService.generateSummary(periodType, periodKey, forceRegenerate);
      setSummaryData(result);
    } catch (error) {
      console.error('生成总结失败:', error);
      setSummaryData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (type: PeriodType) => {
    setPeriodType(type);
    setSummaryData(null);
  };

  const getMoodEmoji = (mood: string): string => {
    const moodKey = mood as keyof typeof MOOD_MAP;
    return MOOD_MAP[moodKey]?.emoji || '😊';
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#2C2420" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>时光总结</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 周期Tab */}
        <View style={styles.tabContainer}>
          <View style={styles.tabBackground}>
            <TouchableOpacity
              style={[styles.tab, periodType === 'week' && styles.tabActive]}
              onPress={() => handleTabChange('week')}
            >
              <Text style={[styles.tabText, periodType === 'week' && styles.tabTextActive]}>
                本周
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, periodType === 'month' && styles.tabActive]}
              onPress={() => handleTabChange('month')}
            >
              <Text style={[styles.tabText, periodType === 'month' && styles.tabTextActive]}>
                本月
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, periodType === 'year' && styles.tabActive]}
              onPress={() => handleTabChange('year')}
            >
              <Text style={[styles.tabText, periodType === 'year' && styles.tabTextActive]}>
                本年
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 生成按钮 */}
        {!summaryData && (
          <TouchableOpacity
            style={[styles.generateButton, loading && styles.generateButtonDisabled]}
            onPress={() => handleGenerate(false)}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.generateButtonText}>生成中...</Text>
              </>
            ) : (
              <Text style={styles.generateButtonText}>
                ✨ 生成{getPeriodLabel(periodType)}总结
              </Text>
            )}
          </TouchableOpacity>
        )}

        {/* 总结结果 */}
        {summaryData && (
          <>
            {/* 叙事段落 */}
            <View style={styles.narrativeCard}>
              <Text style={styles.cardLabel}>📝 时光记录</Text>
              <Text style={styles.narrativeText}>{summaryData.narrative}</Text>
            </View>

            {/* 心情分布 */}
            {summaryData.moodDistribution &&
              Object.keys(summaryData.moodDistribution).length > 0 && (
                <View style={styles.moodCard}>
                  <Text style={styles.cardTitle}>心情回顾</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.moodScrollContent}
                  >
                    {Object.entries(summaryData.moodDistribution).map(([mood, count]) => (
                      <View key={mood} style={styles.moodChip}>
                        <Text style={styles.moodChipText}>
                          {getMoodEmoji(mood)} ×{count}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}

            {/* 关键事件 */}
            {summaryData.keyEvents && summaryData.keyEvents.length > 0 && (
              <View style={styles.eventsCard}>
                <Text style={styles.cardTitle}>关键事件</Text>
                {summaryData.keyEvents.map((event, index) => (
                  <TouchableOpacity
                    key={`event-${event.diaryId}`}
                    style={[
                      styles.eventRow,
                      index < summaryData.keyEvents.length - 1 && styles.eventRowBorder,
                    ]}
                    onPress={() => router.push(`/diary/${event.diaryId}` as any)}
                  >
                    <Text style={styles.eventDate}>
                      {new Date(event.date).toLocaleDateString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                      })}
                    </Text>
                    <Text style={styles.eventTitle} numberOfLines={1}>
                      {event.title}
                    </Text>
                    {event.mood && (
                      <Text style={styles.eventMood}>{getMoodEmoji(event.mood)}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* 重新生成按钮 */}
            <TouchableOpacity
              style={styles.regenerateButton}
              onPress={() => handleGenerate(true)}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#C4872A" />
              ) : (
                <Text style={styles.regenerateButtonText}>↺ 重新生成</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C2420',
  },
  headerPlaceholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },

  // Tab切换
  tabContainer: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  tabBackground: {
    flexDirection: 'row',
    backgroundColor: '#F0EBE3',
    borderRadius: 20,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 16,
  },
  tabActive: {
    backgroundColor: '#C4872A',
  },
  tabText: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // 生成按钮
  generateButton: {
    backgroundColor: '#C4872A',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // 叙事段落
  narrativeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  cardLabel: {
    fontSize: 11,
    color: '#C4872A',
    letterSpacing: 1,
    marginBottom: 8,
  },
  narrativeText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#2C2420',
  },

  // 心情分布
  moodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2C2420',
    marginBottom: 10,
  },
  moodScrollContent: {
    gap: 8,
  },
  moodChip: {
    backgroundColor: '#F5F0E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  moodChipText: {
    fontSize: 12,
    color: '#2C2420',
  },

  // 关键事件
  eventsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  eventRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0E8',
  },
  eventDate: {
    fontSize: 11,
    color: '#8A7A6A',
    width: 48,
  },
  eventTitle: {
    flex: 1,
    fontSize: 13,
    color: '#2C2420',
  },
  eventMood: {
    fontSize: 16,
  },

  // 重新生成按钮
  regenerateButton: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 32,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C4872A',
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  regenerateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C4872A',
  },
  bottomPadding: {
    height: 32,
  },
});
