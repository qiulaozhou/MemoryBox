import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useTagStore } from '../../store/tag.store';
import { COLORS } from '../../constants/colors';
import tagService from '../../services/tag.service';

interface TagSelectorProps {
  selectedTagIds: number[];
  onSelect: (tagIds: number[]) => void;
}

export default function TagSelector({ selectedTagIds, onSelect }: TagSelectorProps) {
  const { tags, loading, setTags, setLoading, setError } = useTagStore();

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    try {
      setLoading(true);
      const fetchedTags = await tagService.getUserTags();
      setTags(fetchedTags);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tagId: number) => {
    if (selectedTagIds.includes(tagId)) {
      onSelect(selectedTagIds.filter((id) => id !== tagId));
    } else {
      onSelect([...selectedTagIds, tagId]);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  }

  if (tags.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>暂无标签，快去创建一个吧</Text>
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {tags.map((tag) => {
        const isSelected = selectedTagIds.includes(tag.id);
        return (
          <TouchableOpacity
            key={tag.id}
            style={[
              styles.tagItem,
              isSelected && { backgroundColor: tag.color + '20', borderColor: tag.color },
            ]}
            onPress={() => toggleTag(tag.id)}
          >
            {tag.icon && <Text style={styles.icon}>{tag.icon}</Text>}
            <Text style={[styles.label, isSelected && { color: tag.color, fontWeight: '600' }]}>
              {tag.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  loadingContainer: {
    padding: 16,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  tagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 6,
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
