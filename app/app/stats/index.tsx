import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../services/api';
import { StatsOverview, MOOD_MAP } from '../../types/diary.types';

export default function StatsScreen() {
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<StatsOverview | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/stats/overview');
      setStats(response.data.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  const formatWords = (words: number): string => {
    if (words >= 10000) {
      return `${(words / 10000).toFixed(1)}w`;
    }
    return words.toString();
  };

  const StatCard = ({ icon, value, label }: { icon: string; value: string | number; label: string }) => (
    <View style={styles.metricCard}>
      <Text style={styles.metricIcon}>{icon}</Text>
      <Text style={styles.metricNumber}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );

  const getHeatmapColor = (count: number): string => {
    if (count === 0) return '#F0EBE3';
    if (count === 1) return '#F5D5A0';
    if (count === 2) return '#E8B86D';
    return '#C4872A';
  };

  const renderHeatmap = () => {
    if (!stats || !stats.weeklyHeatmap) return null;

    // 取最后84天（12周）
    const last84Days = stats.weeklyHeatmap.slice(-84);
    
    // 按7个一组分列
    const columns: typeof last84Days[] = [];
    for (let i = 0; i < last84Days.length; i += 7) {
      columns.push(last84Days.slice(i, i + 7));
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.heatmapScroll}
      >
        {columns.map((column) => (
          <View key={column[0]?.date || `col-${column.length}`} style={styles.heatmapColumn}>
            {column.map((day) => (
              <View
                key={day.date}
                style={[
                  styles.heatmapCell,
                  { backgroundColor: getHeatmapColor(day.count) },
                ]}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    );
  };

  const renderMoodDistribution = () => {
    if (!stats || !stats.moodDistribution) return null;

    const moods = Object.entries(stats.moodDistribution).filter(([_, count]) => count > 0);
    if (moods.length === 0) return null;

    const maxCount = Math.max(...moods.map(([_, count]) => count), 1);

    return moods.map(([mood, count]) => {
      const moodKey = mood as keyof typeof MOOD_MAP;
      const moodData = MOOD_MAP[moodKey];
      if (!moodData) return null;

      const percentage = (count / maxCount) * 100;

      return (
        <View key={mood} style={styles.moodRow}>
          <Text style={styles.moodEmoji}>{moodData.emoji}</Text>
          <Text style={styles.moodName}>{moodData.label}</Text>
          <View style={styles.moodBarContainer}>
            <View style={[styles.moodBar, { width: `${percentage}%` }]} />
          </View>
          <Text style={styles.moodCount}>{count}</Text>
        </View>
      );
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C4872A" />
      </View>
    );
  }

  if (!stats) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>加载失败，请重试</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View>
          <Text style={styles.headerTitle}>记忆统计</Text>
          <Text style={styles.headerSubtitle}>你的日记旅程</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#C4872A" />
        }
      >
        {/* 核心指标卡片 2x2 */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricsRow}>
            <StatCard icon="📖" value={stats.totalDiaries} label="篇日记" />
            <StatCard icon="🔥" value={stats.currentStreakDays} label="连续记录天数" />
          </View>
          <View style={styles.metricsRow}>
            <StatCard icon="✍️" value={formatWords(stats.totalWords)} label="累计字数" />
            <StatCard icon="🏆" value={stats.maxStreakDays} label="最长连续天数" />
          </View>
        </View>

        {/* 热力图 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>记录热力图</Text>
            <Text style={styles.sectionSubtitle}>近12周</Text>
          </View>
          {renderHeatmap()}
          <View style={styles.heatmapLegend}>
            <Text style={styles.legendText}>少</Text>
            <View style={[styles.legendCell, { backgroundColor: '#F0EBE3' }]} />
            <View style={[styles.legendCell, { backgroundColor: '#F5D5A0' }]} />
            <View style={[styles.legendCell, { backgroundColor: '#E8B86D' }]} />
            <View style={[styles.legendCell, { backgroundColor: '#C4872A' }]} />
            <Text style={styles.legendText}>多</Text>
          </View>
        </View>

        {/* 心情分布 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitleFull}>心情分布 · 近30天</Text>
          <View style={styles.moodList}>{renderMoodDistribution()}</View>
        </View>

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAF7F2',
  },
  errorText: {
    fontSize: 14,
    color: '#8A7A6A',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2C2420',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#8A7A6A',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },

  // 核心指标
  metricsContainer: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
    padding: 16,
    position: 'relative',
  },
  metricIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
    fontSize: 22,
    opacity: 0.6,
  },
  metricNumber: {
    fontSize: 30,
    fontWeight: '700',
    color: '#C4872A',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 12,
    color: '#8A7A6A',
    marginTop: 4,
  },

  // 区块
  section: {
    marginTop: 20,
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
  sectionSubtitle: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  sectionTitleFull: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2C2420',
    marginBottom: 10,
  },

  // 热力图
  heatmapScroll: {
    paddingVertical: 8,
  },
  heatmapColumn: {
    gap: 2,
    marginRight: 3,
  },
  heatmapCell: {
    width: 14,
    height: 14,
    borderRadius: 2,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 8,
  },
  legendText: {
    fontSize: 10,
    color: '#8A7A6A',
  },
  legendCell: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },

  // 心情分布
  moodList: {
    gap: 10,
  },
  moodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moodEmoji: {
    fontSize: 18,
    width: 28,
    textAlign: 'center',
  },
  moodName: {
    fontSize: 12,
    color: '#2C2420',
    width: 36,
  },
  moodBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#F0EBE3',
    borderRadius: 4,
    overflow: 'hidden',
  },
  moodBar: {
    height: '100%',
    backgroundColor: '#C4872A',
    borderRadius: 4,
  },
  moodCount: {
    fontSize: 11,
    color: '#8A7A6A',
    width: 28,
    textAlign: 'right',
  },
  bottomPadding: {
    height: 32,
  },
});
