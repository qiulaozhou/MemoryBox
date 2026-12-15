import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import diaryService from '../../services/diary.service';
import { DiaryResponse, MOOD_MAP } from '../../types/diary.types';

export default function TrashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [diaries, setDiaries] = useState<DiaryResponse[]>([]);

  const loadTrash = useCallback(async () => {
    try {
      setLoading(true);
      const response = await diaryService.getTrashList();
      setDiaries(response.records || []);
    } catch (error) {
      console.error('加载回收站失败:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrash();
    }, [loadTrash])
  );

  const formatDeletedTime = (deletedAt?: string): string => {
    if (!deletedAt) return '未知时间';
    
    const now = new Date();
    const deleted = new Date(deletedAt);
    const diffDays = Math.floor((now.getTime() - deleted.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 1) return '今天';
    if (diffDays < 30) return `${diffDays}天前`;
    return `${deleted.getMonth() + 1}月${deleted.getDate()}日`;
  };

  const handleRestore = async (id: number) => {
    try {
      await diaryService.restoreDiary(id);
      setDiaries(diaries.filter((d) => d.id !== id));
      Alert.alert('', '已恢复到时间轴');
    } catch (error: any) {
      Alert.alert('错误', error.message || '恢复失败');
    }
  };

  const handlePermanentDelete = async (id: number) => {
    Alert.alert('永久删除', '此操作无法恢复，确定要永久删除吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await diaryService.permanentlyDeleteDiary(id);
            setDiaries(diaries.filter((d) => d.id !== id));
          } catch (error: any) {
            Alert.alert('错误', error.message || '删除失败');
          }
        },
      },
    ]);
  };

  const handleClearAll = () => {
    if (diaries.length === 0) return;

    Alert.alert('清空回收站', '确定清空回收站？此操作不可恢复', [
      { text: '取消', style: 'cancel' },
      {
        text: '清空',
        style: 'destructive',
        onPress: async () => {
          try {
            await Promise.all(diaries.map((d) => diaryService.permanentlyDeleteDiary(d.id)));
            setDiaries([]);
          } catch (error: any) {
            Alert.alert('错误', error.message || '清空失败');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: DiaryResponse }) => {
    const displayTitle = item.title || item.content.slice(0, 25) || '无内容';
    const displayContent = item.content.slice(0, 40);

    return (
      <View style={styles.card}>
        {/* 顶部行：标题 + 心情 */}
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {displayTitle}
          </Text>
          {item.mood && (
            <Text style={styles.cardMood}>
              {MOOD_MAP[item.mood as keyof typeof MOOD_MAP]?.emoji || ''}
            </Text>
          )}
        </View>

        {/* 中间行：摘要 */}
        {displayContent && (
          <Text style={styles.cardContent} numberOfLines={2}>
            {displayContent}
          </Text>
        )}

        {/* 底部行：删除时间 + 操作按钮 */}
        <View style={styles.cardBottom}>
          <Text style={styles.deletedTime}>
            🗑 删除于 {formatDeletedTime(item.deletedAt)}
          </Text>
          <View style={styles.cardActions}>
            <TouchableOpacity style={styles.restoreButton} onPress={() => handleRestore(item.id)}>
              <Text style={styles.restoreButtonText}>恢复</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handlePermanentDelete(item.id)}
            >
              <Text style={styles.deleteButtonText}>删除</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>回收站</Text>
        {diaries.length > 0 ? (
          <TouchableOpacity onPress={handleClearAll}>
            <Text style={styles.clearButton}>清空</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerPlaceholder} />
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#C4872A" />
        </View>
      ) : (
        <FlatList
          data={diaries}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🗑️</Text>
              <Text style={styles.emptyTitle}>回收站是空的</Text>
              <Text style={styles.emptySubtitle}>删除的日记会在这里保留30天</Text>
            </View>
          }
        />
      )}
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
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 28,
    color: '#C4872A',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C2420',
  },
  clearButton: {
    fontSize: 14,
    color: '#E53935',
  },
  headerPlaceholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingTop: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#8A7A6A',
  },
  cardMood: {
    fontSize: 16,
    opacity: 0.5,
    marginLeft: 8,
  },
  cardContent: {
    fontSize: 12,
    color: '#B0A090',
    lineHeight: 18,
    marginTop: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  deletedTime: {
    fontSize: 11,
    color: '#B0A090',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  restoreButton: {
    backgroundColor: '#FDF3E3',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  restoreButtonText: {
    fontSize: 12,
    color: '#C4872A',
  },
  deleteButton: {
    backgroundColor: '#FFEBEE',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#E53935',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 100,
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
  },
});
