import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { DiaryResponse } from '../../types/diary.types';
import { COLORS } from '../../constants/colors';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';
import { MOODS } from '../../constants/moods';

interface DiaryCardProps {
  diary: DiaryResponse;
  onPress: () => void;
}

export default function DiaryCard({ diary, onPress }: DiaryCardProps) {
  const mood = MOODS.find((m) => m.value === diary.mood);
  const dateStr = format(new Date(diary.diaryDate), 'M月d日', { locale: zhCN });
  
  // 只显示前2个标签
  const visibleTags = diary.tags.slice(0, 2);
  const extraTagsCount = diary.tags.length - 2;

  // 只显示前3张图片
  const visibleImages = diary.images.slice(0, 3);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      {/* 顶部：日期 + 心情 */}
      <View style={styles.topRow}>
        <Text style={styles.date}>{dateStr}</Text>
        {mood && <Text style={styles.moodEmoji}>{mood.emoji}</Text>}
      </View>

      {/* 中间：标题或内容 */}
      {diary.title ? (
        <Text style={styles.title} numberOfLines={2}>
          {diary.title}
        </Text>
      ) : (
        <Text style={styles.content} numberOfLines={3}>
          {diary.content}
        </Text>
      )}

      {/* 底部：标签 + 图片 */}
      <View style={styles.bottomRow}>
        {/* 左边：标签 */}
        <View style={styles.tagsContainer}>
          {visibleTags.map((tag) => (
            <View
              key={tag.id}
              style={[
                styles.tag,
                { backgroundColor: tag.color + '20', borderColor: tag.color + '40' },
              ]}
            >
              <Text style={[styles.tagText, { color: tag.color }]}>{tag.name}</Text>
            </View>
          ))}
          {extraTagsCount > 0 && (
            <Text style={styles.moreTag}>+{extraTagsCount}</Text>
          )}
        </View>

        {/* 右边：图片缩略图 */}
        {visibleImages.length > 0 && (
          <View style={styles.imagesContainer}>
            {visibleImages.map((img) => (
              <Image
                key={img.id}
                source={{ uri: img.thumbnailUrl || img.url }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  // 顶部行：日期 + 心情
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  date: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  moodEmoji: {
    fontSize: 18,
  },
  // 标题或内容
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C2420',
    marginBottom: 10,
    lineHeight: 22,
  },
  content: {
    fontSize: 14,
    color: '#595959',
    marginBottom: 10,
    lineHeight: 22,
  },
  // 底部行：标签 + 图片
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 0.5,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  moreTag: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  // 图片缩略图
  imagesContainer: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 8,
  },
  thumbnail: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#E8DDD0',
  },
});
