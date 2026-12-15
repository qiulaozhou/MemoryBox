import React, { useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import diaryService from '../../services/diary.service';
import { useDiaryStore } from '../../store/diary.store';
import { DiaryResponse, MOOD_MAP } from '../../types/diary.types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

// 天气映射（与MOOD_MAP类似）
const WEATHER_MAP: Record<string, { emoji: string; label: string }> = {
  sunny: { emoji: '☀️', label: '晴天' },
  cloudy: { emoji: '☁️', label: '多云' },
  rainy: { emoji: '🌧️', label: '雨天' },
  snowy: { emoji: '❄️', label: '雪天' },
  windy: { emoji: '🌬️', label: '大风' },
  foggy: { emoji: '🌫️', label: '雾天' },
};

export default function DiaryDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const diaryId = parseInt(params.id as string);

  const { updateDiary: updateDiaryInStore, removeDiary } = useDiaryStore();
  const [loading, setLoading] = useState(true);
  const [diary, setDiary] = useState<DiaryResponse | null>(null);
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
  const [favoriting, setFavoriting] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [moreMenuLayout, setMoreMenuLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const moreButtonRef = useRef<View>(null);

  const loadDiary = useCallback(async () => {
    try {
      setLoading(true);
      const fetchedDiary = await diaryService.getDiaryById(diaryId);
      setDiary(fetchedDiary);
    } catch (error: any) {
      Alert.alert('错误', error.message);
      router.back();
    } finally {
      setLoading(false);
    }
  }, [diaryId, router]);

  useFocusEffect(
    useCallback(() => {
      if (diaryId) {
        void loadDiary();
      }
    }, [diaryId, loadDiary])
  );

  const handleToggleFavorite = async () => {
    if (!diary || favoriting) return;

    // 乐观更新
    const previousState = diary.isFavorited;
    setDiary({ ...diary, isFavorited: !diary.isFavorited });

    try {
      setFavoriting(true);
      if (previousState) {
        await diaryService.deleteFavorite(diaryId);
      } else {
        await diaryService.addFavorite(diaryId);
      }
      updateDiaryInStore({ ...diary, isFavorited: !previousState });
    } catch {
      // 失败时回滚
      setDiary({ ...diary, isFavorited: previousState });
      Alert.alert('操作失败', '请重试');
    } finally {
      setFavoriting(false);
    }
  };

  const handleEdit = () => {
    router.push(`/diary/edit/${diaryId}` as any);
  };

  const handleMorePress = () => {
    if (showMoreMenu) {
      setShowMoreMenu(false);
      return;
    }
    moreButtonRef.current?.measureInWindow((x, y, width, height) => {
      setMoreMenuLayout({ x, y, width, height });
      setShowMoreMenu(true);
    });
  };

  const closeMoreMenu = () => {
    setShowMoreMenu(false);
  };

  const onSharePress = () => {
    closeMoreMenu();
    handleShare();
  };

  const onDeletePress = () => {
    closeMoreMenu();
    handleDelete();
  };

  const handleShare = async () => {
    if (!diary) return;
    const dateText = format(new Date(diary.diaryDate), 'yyyy-MM-dd');
    const title = diary.title?.trim() || '无题日记';
    const snippet = (diary.content || '').trim();
    const preview = snippet.length > 120 ? `${snippet.slice(0, 120)}...` : snippet;
    const shareText = [`【记忆盒子】${title}`, `日期：${dateText}`, preview]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share({
        title: `记忆盒子 - ${title}`,
        message: shareText,
      });
    } catch (error: any) {
      // User-cancel is expected on many platforms.
      if (error?.message?.includes('User did not share')) {
        return;
      }
      Alert.alert('提示', '分享失败，请稍后重试');
    }
  };

  const handleDelete = () => {
    Alert.alert('删除日记', '确定要删除这篇日记吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await diaryService.deleteDiary(diaryId);
            removeDiary(diaryId);
            router.replace('/(tabs)/' as any);
          } catch (error: any) {
            Alert.alert('错误', error.message || '删除失败');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C4872A" />
      </View>
    );
  }

  if (!diary) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>日记不存在</Text>
      </View>
    );
  }

  const diaryDateObj = new Date(diary.diaryDate);
  const weekday = format(diaryDateObj, 'EEEE', { locale: zhCN });

  return (
    <View style={styles.container}>
      {/* 顶部操作栏 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color="#8A7A6A" />
        </TouchableOpacity>
        <View style={styles.actions}>
          <TouchableOpacity 
            onPress={handleToggleFavorite} 
            disabled={favoriting}
            style={styles.actionButton}
          >
            <Ionicons
              name={diary.isFavorited ? 'star' : 'star-outline'}
              size={24}
              color={diary.isFavorited ? '#C4872A' : '#8A7A6A'}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleEdit} style={styles.actionButton}>
            <Ionicons name="create-outline" size={24} color="#8A7A6A" />
          </TouchableOpacity>
          <View ref={moreButtonRef} collapsable={false}>
            <TouchableOpacity onPress={handleMorePress} style={styles.actionButton}>
              <Ionicons name="ellipsis-horizontal" size={24} color="#8A7A6A" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 更多菜单弹窗 */}
      <Modal
        visible={showMoreMenu}
        transparent
        animationType="fade"
        onRequestClose={closeMoreMenu}
      >
        <View style={styles.moreMenuOverlay}>
          <TouchableWithoutFeedback onPress={closeMoreMenu}>
            <View style={styles.moreMenuBackdrop} />
          </TouchableWithoutFeedback>
          <View
            style={[
              styles.moreMenuBox,
              {
                top: moreMenuLayout.y + moreMenuLayout.height + 6,
                right: 16,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.moreMenuItem}
              onPress={onSharePress}
              activeOpacity={0.7}
            >
              <Ionicons name="share-outline" size={20} color="#2C2420" />
              <Text style={styles.moreMenuText}>分享</Text>
            </TouchableOpacity>
            <View style={styles.moreMenuDivider} />
            <TouchableOpacity
              style={[styles.moreMenuItem, styles.moreMenuItemDanger]}
              onPress={onDeletePress}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={20} color="#E53935" />
              <Text style={styles.moreMenuTextDanger}>删除</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 日期区域 */}
        <View style={styles.dateSection}>
          <Text style={styles.dateText}>
            {format(diaryDateObj, 'yyyy年MM月dd日', { locale: zhCN })}
          </Text>
          <Text style={styles.weekdayText}>{weekday}</Text>

          {/* 属性行 */}
          <View style={styles.attributeRow}>
            {/* 心情 */}
            {diary.mood && MOOD_MAP[diary.mood as keyof typeof MOOD_MAP] && (
              <View style={styles.attributeChip}>
                <Text style={styles.attributeEmoji}>
                  {MOOD_MAP[diary.mood as keyof typeof MOOD_MAP].emoji}
                </Text>
                <Text style={styles.attributeLabel}>
                  {MOOD_MAP[diary.mood as keyof typeof MOOD_MAP].label}
                </Text>
              </View>
            )}

            {/* 天气 */}
            {diary.weather && WEATHER_MAP[diary.weather] && (
              <View style={styles.attributeChip}>
                <Text style={styles.attributeEmoji}>{WEATHER_MAP[diary.weather].emoji}</Text>
                <Text style={styles.attributeLabel}>{WEATHER_MAP[diary.weather].label}</Text>
              </View>
            )}

            {/* 地点 */}
            {diary.locationCity && (
              <View style={styles.locationChip}>
                <Text style={styles.locationText}>📍 {diary.locationCity}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 标签行 */}
        {diary.tags.length > 0 && (
          <View style={styles.tagsRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagsScrollContent}
            >
              {diary.tags.map((tag) => (
                <View
                  key={tag.id}
                  style={[
                    styles.tagChip,
                    { backgroundColor: tag.color + '20', borderColor: tag.color },
                  ]}
                >
                  {tag.icon && <Text style={styles.tagIcon}>{tag.icon}</Text>}
                  <Text style={[styles.tagText, { color: tag.color }]}>{tag.name}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* 分割线 */}
        <View style={styles.divider} />

        {/* 正文内容区 */}
        <View style={styles.contentSection}>
          {/* 标题 */}
          {diary.title && <Text style={styles.title}>{diary.title}</Text>}

          {/* 正文 */}
          <Text style={styles.contentText}>{diary.content}</Text>
        </View>

        {/* 图片区域 */}
        {diary.images.length > 0 && (
          <View style={styles.imagesSection}>
            <Text style={styles.imagesTitle}>图片</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.imagesScrollContent}
            >
              {diary.images.map((image) => (
                <TouchableOpacity
                  key={image.id}
                  onPress={() => setFullScreenImage(image.url)}
                >
                  <Image source={{ uri: image.url }} style={styles.image} resizeMode="cover" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* 底部信息栏 */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomLeft}>
          <Text style={styles.bottomText}>
            共{diary.wordCount}字 · 创建于 {format(new Date(diary.createdAt), 'HH:mm')}
          </Text>
        </View>
        <View style={styles.bottomRight}>
          <Text style={styles.bottomText}>
            {diary.isPrivate ? '🔒 私密' : '🌐 公开'}
          </Text>
        </View>
      </View>

      {/* 图片全屏查看Modal */}
      <Modal
        visible={!!fullScreenImage}
        transparent
        animationType="fade"
        onRequestClose={() => setFullScreenImage(null)}
      >
        <View style={styles.fullScreenModal}>
          <TouchableOpacity
            style={styles.fullScreenCloseButton}
            onPress={() => setFullScreenImage(null)}
          >
            <Ionicons name="close" size={32} color="#FFFFFF" />
          </TouchableOpacity>
          {fullScreenImage && (
            <Image
              source={{ uri: fullScreenImage }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAF7F2',
  },
  errorText: {
    fontSize: 16,
    color: '#8A7A6A',
  },

  // 顶部操作栏
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 38,
    color: '#C4872A',
    fontWeight: '300',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionButton: {
    padding: 4,
  },

  scrollView: {
    flex: 1,
  },

  // 日期区域
  dateSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  dateText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2420',
  },
  weekdayText: {
    fontSize: 13,
    color: '#8A7A6A',
    marginTop: 2,
  },
  attributeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  attributeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FDF3E3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  attributeEmoji: {
    fontSize: 14,
  },
  attributeLabel: {
    fontSize: 12,
    color: '#C4872A',
  },
  locationChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  locationText: {
    fontSize: 12,
    color: '#8A7A6A',
  },

  // 标签行
  tagsRow: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    marginBottom: 16,
  },
  tagsScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  tagIcon: {
    fontSize: 12,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // 分割线
  divider: {
    height: 1,
    backgroundColor: '#E8DDD0',
    marginHorizontal: 20,
    marginBottom: 16,
  },

  // 正文内容
  contentSection: {
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2420',
    marginBottom: 16,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  contentText: {
    fontSize: 15,
    color: '#2C2420',
    lineHeight: 26,
  },

  // 图片区域
  imagesSection: {
    marginHorizontal: 20,
    marginTop: 16,
  },
  imagesTitle: {
    fontSize: 12,
    color: '#8A7A6A',
    marginBottom: 8,
  },
  imagesScrollContent: {
    gap: 8,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },

  // 底部信息栏
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E8DDD0',
  },
  bottomLeft: {},
  bottomRight: {},
  bottomText: {
    fontSize: 11,
    color: '#8A7A6A',
  },

  // 全屏图片Modal
  fullScreenModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },

  bottomPadding: {
    height: 32,
  },

  // 更多菜单弹窗（透明遮罩，点击任意处或更多按钮可关闭）
  moreMenuOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  moreMenuBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  moreMenuBox: {
    position: 'absolute',
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  moreMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  moreMenuItemDanger: {},
  moreMenuText: {
    fontSize: 15,
    color: '#2C2420',
    fontWeight: '500',
  },
  moreMenuTextDanger: {
    fontSize: 15,
    color: '#E53935',
    fontWeight: '500',
  },
  moreMenuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E8DDD0',
    marginHorizontal: 10,
  },
});
