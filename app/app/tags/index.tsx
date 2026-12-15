import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import tagService from '../../services/tag.service';
import { TagResponse } from '../../types/diary.types';

const COLOR_OPTIONS = [
  '#C4872A',
  '#E53935',
  '#43A047',
  '#1E88E5',
  '#8E24AA',
  '#F4511E',
  '#00897B',
  '#6D4C41',
];

export default function TagsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTag, setEditingTag] = useState<TagResponse | null>(null);

  // 表单状态
  const [tagName, setTagName] = useState('');
  const [tagIcon, setTagIcon] = useState('');
  const [tagColor, setTagColor] = useState(COLOR_OPTIONS[0]);

  const loadTags = useCallback(async () => {
    try {
      const fetchedTags = await tagService.getUserTags();
      setTags(fetchedTags);
    } catch (error) {
      console.error('加载标签失败:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTags();
    }, [loadTags])
  );

  const handleOpenModal = (tag?: TagResponse) => {
    if (tag) {
      // 编辑模式
      setEditingTag(tag);
      setTagName(tag.name);
      setTagIcon(tag.icon || '');
      setTagColor(tag.color);
    } else {
      // 新建模式
      setEditingTag(null);
      setTagName('');
      setTagIcon('');
      setTagColor(COLOR_OPTIONS[0]);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingTag(null);
    setTagName('');
    setTagIcon('');
    setTagColor(COLOR_OPTIONS[0]);
  };

  const handleSave = async () => {
    if (!tagName.trim()) {
      Alert.alert('提示', '请输入标签名称');
      return;
    }

    try {
      if (editingTag) {
        // 编辑标签
        const updated = await tagService.updateTag(editingTag.id, {
          name: tagName.trim(),
          icon: tagIcon.trim() || undefined,
          color: tagColor,
        });
        setTags(tags.map((t) => (t.id === editingTag.id ? updated : t)));
      } else {
        // 新建标签
        const newTag = await tagService.createTag({
          name: tagName.trim(),
          icon: tagIcon.trim() || undefined,
          color: tagColor,
        });
        setTags([...tags, newTag]);
      }
      handleCloseModal();
    } catch (error: any) {
      Alert.alert('错误', error.message || '保存失败');
    }
  };

  const handleDelete = (tag: TagResponse) => {
    Alert.alert(
      '删除标签',
      `确定删除「${tag.name}」吗？该标签下的日记不会被删除`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await tagService.deleteTag(tag.id);
              setTags(tags.filter((t) => t.id !== tag.id));
            } catch (error: any) {
              Alert.alert('错误', error.message || '删除失败');
            }
          },
        },
      ]
    );
  };

  const renderTagItem = ({ item }: { item: TagResponse }) => (
    <TouchableOpacity
      style={styles.tagRow}
      activeOpacity={0.7}
      onLongPress={() => handleDelete(item)}
    >
      {/* 左侧圆形色块 */}
      <View style={[styles.tagCircle, { backgroundColor: item.color }]}>
        {item.icon ? (
          <Text style={styles.tagCircleIcon}>{item.icon}</Text>
        ) : (
          <Text style={styles.tagCircleText}>{item.name.charAt(0)}</Text>
        )}
      </View>

      {/* 中间标签信息 */}
      <View style={styles.tagInfo}>
        <Text style={styles.tagName}>{item.name}</Text>
        <Text style={styles.tagCount}>共{item.diaryCount || 0}篇日记</Text>
      </View>

      {/* 右侧编辑按钮 */}
      <TouchableOpacity
        style={styles.editButton}
        onPress={() => handleOpenModal(item)}
      >
        <Text style={styles.editButtonText}>编辑</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#2C2420" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>标签管理</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => handleOpenModal()}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* 标签列表 */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#C4872A" />
        </View>
      ) : (
        <>
          <View style={styles.listWrapper}>
            <FlatList
              data={tags}
              keyExtractor={(item) => item.id.toString()}
              renderItem={renderTagItem}
              contentContainerStyle={styles.listContent}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>暂无标签</Text>
                  <Text style={styles.emptySubtext}>点击右上角「+」创建标签</Text>
                </View>
              }
            />
          </View>
          <View style={[styles.footerHint, { paddingBottom: Math.max(16, insets.bottom) }]}>
            <Text style={styles.footerHintText}>长按标签可以删除</Text>
          </View>
        </>
      )}

      {/* 新建/编辑标签 Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingTag ? '编辑标签' : '新建标签'}
              </Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <Ionicons name="close" size={24} color="#2C2420" />
              </TouchableOpacity>
            </View>

            {/* 标签名称 */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>标签名称</Text>
              <TextInput
                style={styles.input}
                placeholder="输入标签名称"
                placeholderTextColor="#8A7A6A"
                value={tagName}
                onChangeText={setTagName}
                maxLength={20}
              />
            </View>

            {/* 图标 */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>图标（可选）</Text>
              <TextInput
                style={[styles.input, styles.iconInput]}
                placeholder="输入emoji图标，如 🌱"
                placeholderTextColor="#8A7A6A"
                value={tagIcon}
                onChangeText={setTagIcon}
                maxLength={2}
              />
            </View>

            {/* 颜色选择 */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>颜色</Text>
              <View style={styles.colorPicker}>
                {COLOR_OPTIONS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setTagColor(color)}
                  >
                    {tagColor === color ? (
                      <View style={styles.colorCircleSelected}>
                        <View
                          style={[styles.colorCircle, { backgroundColor: color }]}
                        />
                      </View>
                    ) : (
                      <View style={[styles.colorCircle, { backgroundColor: color }]} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 按钮 */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCloseModal}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  addButton: {
    padding: 4,
  },
  addButtonText: {
    fontSize: 22,
    color: '#C4872A',
    fontWeight: '600',
  },

  // 列表
  listWrapper: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  separator: {
    height: 1,
    backgroundColor: '#F5F0E8',
  },
  tagCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagCircleIcon: {
    fontSize: 18,
  },
  tagCircleText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  tagInfo: {
    flex: 1,
    marginLeft: 12,
  },
  tagName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#2C2420',
  },
  tagCount: {
    fontSize: 12,
    color: '#8A7A6A',
    marginTop: 2,
  },
  editButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  editButtonText: {
    fontSize: 12,
    color: '#C4872A',
  },

  // 空状态
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 15,
    color: '#8A7A6A',
  },
  emptySubtext: {
    fontSize: 12,
    color: '#B0A090',
    marginTop: 6,
  },

  footerHint: {
    paddingVertical: 12,
    paddingBottom: 16,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F5F0E8',
  },
  footerHintText: {
    fontSize: 12,
    color: '#B0A090',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C2420',
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8A7A6A',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E8DDD0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2C2420',
  },
  iconInput: {
    fontSize: 18,
    textAlign: 'center',
    width: 60,
  },
  colorPicker: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  colorCircleSelected: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#C4872A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F0E8',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8A7A6A',
  },
  saveButton: {
    backgroundColor: '#C4872A',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
