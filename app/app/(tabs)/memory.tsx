import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../../services/api';
import { DiaryResponse, MOOD_MAP } from '../../types/diary.types';

export default function MemoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [onThisDayDiaries, setOnThisDayDiaries] = useState<DiaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadOnThisDay();
  }, []);

  const loadOnThisDay = async () => {
    try {
      const today = new Date();
      const month = today.getMonth() + 1;
      const day = today.getDate();

      const response = await api.get('/diaries/on-this-day', {
        params: { month, day },
      });
      setOnThisDayDiaries(response.data.data || []);
    } catch (error) {
      console.error('加载那年今日失败:', error);
      setOnThisDayDiaries([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadOnThisDay();
  };

  const getYearsAgo = (diaryDate: string) => {
    const diary = new Date(diaryDate);
    const now = new Date();
    return now.getFullYear() - diary.getFullYear();
  };

  const formatDate = () => {
    const today = new Date();
    return `${today.getMonth() + 1}月${today.getDate()}日`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>回忆</Text>
        <Text style={styles.headerDate}>{formatDate()}</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#C4872A"
          />
        }
      >
        {/* 那年今日区域 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🕰 历史上的今天</Text>
            {!loading && onThisDayDiaries.length > 0 && (
              <Text style={styles.sectionCount}>共{onThisDayDiaries.length}条</Text>
            )}
          </View>

          {loading ? (
            // 骨架屏
            <View style={styles.skeletonContainer}>
              <View style={styles.skeleton} />
              <View style={styles.skeleton} />
              <View style={styles.skeleton} />
            </View>
          ) : onThisDayDiaries.length > 0 ? (
            // 历史日记列表
            <View style={styles.diaryList}>
              {onThisDayDiaries.map((diary) => (
                <TouchableOpacity
                  key={diary.id}
                  style={styles.diaryCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/diary/${diary.id}` as any)}
                >
                  <View style={styles.diaryHeader}>
                    <View style={styles.yearsAgoBadge}>
                      <Text style={styles.yearsAgoText}>
                        {getYearsAgo(diary.diaryDate)}年前
                      </Text>
                    </View>
                    <View style={styles.diaryMeta}>
                      <Text style={styles.diaryDate}>
                        {new Date(diary.diaryDate).toLocaleDateString('zh-CN')}
                      </Text>
                      {diary.mood && (
                        <Text style={styles.diaryMood}>
                          {MOOD_MAP[diary.mood as keyof typeof MOOD_MAP]?.emoji || ''}
                        </Text>
                      )}
                    </View>
                  </View>
                  <Text style={styles.diaryTitle} numberOfLines={2}>
                    {diary.title || diary.content.substring(0, 30) + (diary.content.length > 30 ? '...' : '')}
                  </Text>
                  {diary.tags.length > 0 && (
                    <View style={styles.diaryTags}>
                      {diary.tags.slice(0, 2).map((tag) => (
                        <View key={tag.id} style={styles.diaryTag}>
                          {tag.icon && <Text style={styles.diaryTagIcon}>{tag.icon}</Text>}
                          <Text style={styles.diaryTagText}>{tag.name}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            // 空状态
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📭</Text>
              <Text style={styles.emptyTitle}>今天还没有历史记录</Text>
              <Text style={styles.emptySubtitle}>
                继续记录，未来的你会感谢现在的你 ✨
              </Text>
            </View>
          )}
        </View>

        {/* AI时光总结入口卡片 */}
        <TouchableOpacity
          style={styles.summaryCard}
          activeOpacity={0.8}
          onPress={() => router.push('/ai/summary' as any)}
        >
          <LinearGradient
            colors={['#FDF3E3', '#FAF7F2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.summaryGradient}
          >
            <View style={styles.summaryLeft}>
              <Text style={styles.summaryEmoji}>✨</Text>
              <Text style={styles.summaryTitle}>AI 时光总结</Text>
              <Text style={styles.summarySubtitle}>
                自动生成周记 · 月记 · 年记
              </Text>
            </View>
            <View style={styles.summaryRight}>
              <View style={styles.summaryButton}>
                <Text style={styles.summaryButtonText}>生成 ›</Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2420',
  },
  headerDate: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2C2420',
  },
  sectionCount: {
    fontSize: 11,
    color: '#8A7A6A',
  },

  // 骨架屏
  skeletonContainer: {
    gap: 12,
  },
  skeleton: {
    height: 80,
    backgroundColor: '#F0EBE3',
    borderRadius: 8,
  },

  // 日记列表
  diaryList: {
    gap: 10,
  },
  diaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  diaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  yearsAgoBadge: {
    backgroundColor: '#FDF3E3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  yearsAgoText: {
    fontSize: 11,
    color: '#C4872A',
    fontWeight: '500',
  },
  diaryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  diaryDate: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  diaryMood: {
    fontSize: 16,
  },
  diaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C2420',
    lineHeight: 20,
    marginTop: 6,
  },
  diaryTags: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  diaryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FDF3E3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  diaryTagIcon: {
    fontSize: 10,
  },
  diaryTagText: {
    fontSize: 10,
    color: '#C4872A',
  },

  // 空状态
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#8A7A6A',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#B0A090',
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  // AI时光总结卡片
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F5E6C8',
  },
  summaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  summaryLeft: {
    flex: 1,
  },
  summaryEmoji: {
    fontSize: 24,
    marginBottom: 6,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2C2420',
  },
  summarySubtitle: {
    fontSize: 11,
    color: '#8A7A6A',
    marginTop: 3,
  },
  summaryRight: {
    alignSelf: 'center',
  },
  summaryButton: {
    backgroundColor: '#C4872A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  summaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomPadding: {
    height: 32,
  },
});
