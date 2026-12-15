import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useDiaryStore } from '../../store/diary.store';
import { useAuthStore } from '../../store/auth.store';
import diaryService from '../../services/diary.service';
import { Ionicons } from '@expo/vector-icons';
import { DiaryResponse } from '../../types/diary.types';
import { formatDate, getSnippet, getMoodEmoji } from '../../utils';

// 时间轴条目类型
type TimelineItem =
  | { type: 'month-header'; yearMonth: string; label: string; key: string }
  | { type: 'diary'; diary: DiaryResponse; isFirst: boolean };

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    timelineList,
    hasMore,
    nextCursorDate,
    nextCursorId,
    loading,
    setLoading,
    setError,
    setTimeline,
    appendTimeline,
  } = useDiaryStore();

  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [onThisDayDiary, setOnThisDayDiary] = useState<DiaryResponse | null>(null);

  // 刷新首页时间线（首屏/回到页面/下拉刷新）
  const refreshTimeline = useCallback(async () => {
    try {
      setLoading(true);

      const response = await diaryService.getTimeline({
        size: 20,
      });

      setTimeline(
        response.records,
        response.hasMore,
        response.nextCursorDate,
        response.nextCursorId
      );
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setError, setLoading, setTimeline]);

  // 加载更多时间线（游标分页）
  const loadMoreTimeline = useCallback(async () => {
    try {
      setLoadingMore(true);

      const response = await diaryService.getTimeline({
        cursorDate: nextCursorDate || undefined,
        cursorId: nextCursorId || undefined,
        size: 20,
      });

      appendTimeline(
        response.records,
        response.hasMore,
        response.nextCursorDate,
        response.nextCursorId
      );
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoadingMore(false);
    }
  }, [appendTimeline, nextCursorDate, nextCursorId, setError]);

  // 加载那年今日
  const loadOnThisDay = useCallback(async () => {
    try {
      const now = new Date();
      const month = now.getMonth() + 1;
      const day = now.getDate();
      const diaries = await diaryService.getOnThisDay(month, day);
      setOnThisDayDiary(diaries?.[0] || null);
    } catch (error) {
      console.error('Failed to load on this day:', error);
    }
  }, []);

  // 每次进入时间线页面都刷新一次，避免陈旧数据
  useFocusEffect(
    useCallback(() => {
      void Promise.all([refreshTimeline(), loadOnThisDay()]);
    }, [loadOnThisDay, refreshTimeline])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([refreshTimeline(), loadOnThisDay()]);
  }, [loadOnThisDay, refreshTimeline]);

  const loadMore = useCallback(() => {
    if (!loading && !loadingMore && hasMore) {
      void loadMoreTimeline();
    }
  }, [hasMore, loadMoreTimeline, loading, loadingMore]);

  // 构建时间轴条目列表（按月份分组）
  const timelineItems = useMemo(() => {
    const items: TimelineItem[] = [];
    let currentMonth = '';

    timelineList.forEach((diary, index) => {
      const yearMonth = diary.diaryDate.substring(0, 7); // "2026-02"

      if (yearMonth !== currentMonth) {
        currentMonth = yearMonth;
        const [year, month] = yearMonth.split('-');
        items.push({
          type: 'month-header',
          yearMonth,
          label: `${year}年${parseInt(month)}月`,
          key: `header-${yearMonth}-${items.length}`,
        });
      }

      items.push({
        type: 'diary',
        diary,
        isFirst: index === 0 || timelineList[index - 1].diaryDate.substring(0, 7) !== yearMonth,
      });
    });

    return items;
  }, [timelineList]);

  // 渲染那年今日Banner
  const renderOnThisDayBanner = () => {
    if (!onThisDayDiary) return null;

    const yearsAgo = new Date().getFullYear() - new Date(onThisDayDiary.diaryDate).getFullYear();
    const title = onThisDayDiary.title || getSnippet(onThisDayDiary.content, 20);

    return (
      <TouchableOpacity
        style={styles.onThisDayBanner}
        onPress={() => router.push(`/diary/${onThisDayDiary.id}` as any)}
        activeOpacity={0.8}
      >
        <View style={styles.bannerLeftBar} />
        <View style={styles.bannerContent}>
          <Text style={styles.bannerTag}>🕰 那年今日</Text>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.bannerDate}>
            {yearsAgo}年前的今天 · {formatDate(onThisDayDiary.diaryDate, 'M月d日')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#C4872A" />
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📖</Text>
        <Text style={styles.emptyTitle}>还没有日记</Text>
        <Text style={styles.emptyText}>点击下方 ✎ 按钮开始记录</Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return null;

    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator size="small" color="#C4872A" />
      </View>
    );
  };

  // 渲染月份分组Header
  const renderMonthHeader = (yearMonth: string, label: string) => {
    const monthLabel = label.split('年')[1]; // "2月"

    return (
      <View style={styles.monthHeader}>
        <View style={styles.monthLeftCol}>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
        </View>
        <View style={styles.monthMiddleCol}>
          <View style={styles.monthDot} />
        </View>
        <View style={styles.monthRightCol}>
          <Text style={styles.monthTitle}>{label}</Text>
        </View>
      </View>
    );
  };

  // 渲染日记条目行（时间轴+卡片）
  const renderDiaryRow = (diary: DiaryResponse, isFirst: boolean) => {
    const day = new Date(diary.diaryDate).getDate();
    const visibleTags = diary.tags.slice(0, 2);
    const extraTagsCount = diary.tags.length - 2;
    const visibleImages = diary.images.slice(0, 3);

    return (
      <View style={styles.diaryRow}>
        {/* 左列：日期 */}
        <View style={styles.diaryLeftCol}>
          <Text style={styles.diaryDay}>{day}</Text>
        </View>

        {/* 中列：时间轴 */}
        <View style={styles.diaryMiddleCol}>
          {/* 上半竖线 */}
          <View
            style={[
              styles.timelineLineTop,
              isFirst && styles.timelineLineHidden,
            ]}
          />
          {/* 圆点 */}
          <View style={styles.timelineDot} />
          {/* 下半竖线 */}
          <View style={styles.timelineLineBottom} />
        </View>

        {/* 右列：日记卡片 */}
        <TouchableOpacity
          style={styles.diaryCard}
          onPress={() => router.push(`/diary/${diary.id}` as any)}
          activeOpacity={0.8}
        >
          {/* 第一行：标题 + 心情 */}
          <View style={styles.cardTopRow}>
            {diary.title ? (
              <Text style={styles.cardTitle} numberOfLines={1}>
                {diary.title}
              </Text>
            ) : (
              <Text style={styles.cardContent} numberOfLines={2}>
                {diary.content}
              </Text>
            )}
            {diary.mood && (
              <Text style={styles.cardMoodEmoji}>{getMoodEmoji(diary.mood)}</Text>
            )}
          </View>

          {/* 底部：标签 + 图片 */}
          <View style={styles.cardBottom}>
            {/* 标签 */}
            <View style={styles.cardTags}>
              {visibleTags.map((tag) => (
                <View
                  key={tag.id}
                  style={[
                    styles.cardTag,
                    { backgroundColor: tag.color + '20', borderColor: tag.color + '40' },
                  ]}
                >
                  <Text style={[styles.cardTagText, { color: tag.color }]}>
                    {tag.name}
                  </Text>
                </View>
              ))}
              {extraTagsCount > 0 && (
                <Text style={styles.cardMoreTag}>+{extraTagsCount}</Text>
              )}
            </View>

            {/* 图片缩略图 */}
            {visibleImages.length > 0 && (
              <View style={styles.cardImages}>
                {visibleImages.map((img) => (
                  <Image
                    key={img.id}
                    source={{ uri: img.thumbnailUrl || img.url }}
                    style={styles.cardThumbnail}
                    resizeMode="cover"
                  />
                ))}
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  // 渲染时间轴条目
  const renderTimelineItem = ({ item }: { item: TimelineItem }) => {
    if (item.type === 'month-header') {
      return renderMonthHeader(item.yearMonth, item.label);
    } else {
      return renderDiaryRow(item.diary, item.isFirst);
    }
  };

  const currentDate = formatDate(new Date().toISOString(), 'yyyy年M月');

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.greeting}>你好，{user?.nickname || '访客'} 👋</Text>
        </View>
        <View style={styles.headerBottom}>
          <Text style={styles.headerDate}>{currentDate}</Text>
          <Text style={styles.headerCount}>共{timelineList.length}篇</Text>
        </View>
      </View>

      <FlatList
        data={timelineItems}
        keyExtractor={(item) =>
          item.type === 'month-header' ? item.key : `diary-${item.diary.id}`
        }
        ListHeaderComponent={renderOnThisDayBanner}
        renderItem={renderTimelineItem}
        contentContainerStyle={[
          styles.listContainer,
          timelineItems.length === 0 && styles.emptyList,
        ]}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#C4872A']}
            tintColor="#C4872A"
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  // Header 样式
  header: {
    backgroundColor: '#FAF7F2',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  greeting: {
    fontSize: 14,
    color: '#8A7A6A',
  },
  headerBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 2,
  },
  headerDate: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2420',
  },
  headerCount: {
    fontSize: 12,
    color: '#8A7A6A',
  },
  // 那年今日 Banner
  onThisDayBanner: {
    backgroundColor: '#FDF3E3',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bannerLeftBar: {
    width: 3,
    alignSelf: 'stretch',
    backgroundColor: '#C4872A',
    borderRadius: 2,
    marginRight: 10,
  },
  bannerContent: {
    flex: 1,
  },
  bannerTag: {
    fontSize: 11,
    color: '#C4872A',
    marginBottom: 4,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C2420',
    marginBottom: 4,
  },
  bannerDate: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  // 列表
  listContainer: {
    paddingTop: 12,
    paddingLeft: 0,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2C2420',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#8A7A6A',
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  // 月份分组Header
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingLeft: 16,
  },
  monthLeftCol: {
    width: 40,
    alignItems: 'flex-end',
    paddingRight: 0,
  },
  monthLabel: {
    fontSize: 13,
    color: '#C4872A',
    fontWeight: '500',
  },
  monthMiddleCol: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C4872A',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  monthRightCol: {
    flex: 1,
    paddingLeft: 0,
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2C2420',
  },
  // 日记条目行
  diaryRow: {
    flexDirection: 'row',
    paddingLeft: 16,
    paddingRight: 16,
    marginBottom: 8
  },
  diaryLeftCol: {
    width: 40,
    alignItems: 'flex-end',
    paddingTop: 4,
  },
  diaryDay: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  diaryMiddleCol: {
    width: 34,
    alignItems: 'center',
    position: 'relative',
  },
  // 时间轴竖线和圆点
  timelineLineTop: {
    position: 'absolute',
    top: 0,
    width: 1.5,
    backgroundColor: '#E8DDD0',
    height: '50%',
  },
  timelineLineHidden: {
    backgroundColor: 'transparent',
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D4A96A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    marginTop: 4,
    zIndex: 1,
  },
  timelineLineBottom: {
    position: 'absolute',
    bottom: 0,
    width: 1.5,
    backgroundColor: '#E8DDD0',
    height: '50%',
  },
  // 日记卡片
  diaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardMoodEmoji: {
    fontSize: 16,
    marginLeft: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#2C2420',
    lineHeight: 20,
  },
  cardContent: {
    flex: 1,
    fontSize: 13,
    color: '#595959',
    lineHeight: 20,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  cardTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 0.5,
  },
  cardTagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  cardMoreTag: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  cardImages: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 8,
  },
  cardThumbnail: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#E8DDD0',
  },
});
