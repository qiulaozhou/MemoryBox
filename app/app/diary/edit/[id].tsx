import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import MoodSelector from '../../../components/diary/MoodSelector';
import WeatherSelector from '../../../components/diary/WeatherSelector';
import TagSelector from '../../../components/diary/TagSelector';
import ImagePickerComponent from '../../../components/diary/ImagePicker';
import diaryService from '../../../services/diary.service';
import uploadService from '../../../services/upload.service';
import aiService from '../../../services/ai.service';
import tagService from '../../../services/tag.service';
import { useDiaryStore } from '../../../store/diary.store';
import { useTagStore } from '../../../store/tag.store';
import { format } from 'date-fns';
import { Mood, MOOD_MAP, TagSuggestResponse } from '../../../types/diary.types';

export default function EditDiaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { updateDiary } = useDiaryStore();
  const { tags } = useTagStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [diaryDate, setDiaryDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [mood, setMood] = useState<string | undefined>();
  const [weather, setWeather] = useState<string | undefined>();
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // 存储初始值用于检测未保存改动
  const initialValuesRef = useRef('');

  // AI 情感识别
  const [detectedMood, setDetectedMood] = useState<Mood | null>(null);
  const [showEmotionBanner, setShowEmotionBanner] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // AI 润色
  const [showPolishModal, setShowPolishModal] = useState(false);
  const [polishStyle, setPolishStyle] = useState<'literary' | 'casual' | 'concise' | 'classical'>('literary');
  const [polishLevel, setPolishLevel] = useState<'light' | 'moderate' | 'heavy'>('moderate');
  const [polishing, setPolishing] = useState(false);
  const [showPolishResultModal, setShowPolishResultModal] = useState(false);
  const [polishedContent, setPolishedContent] = useState('');
  const [originalContentForPolish, setOriginalContentForPolish] = useState('');

  // AI 标签推荐
  const [aiTagSuggestions, setAiTagSuggestions] = useState<TagSuggestResponse | null>(null);
  const [loadingTagSuggestions, setLoadingTagSuggestions] = useState(false);
  const [hasRequestedTagSuggestions, setHasRequestedTagSuggestions] = useState(false);

  useEffect(() => {
    loadDiary();
  }, [id]);

  useEffect(() => {
    if (content.trim().length >= 50) {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      debounceTimer.current = setTimeout(() => {
        handleEmotionDetection();
      }, 2000);
    }
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [content]);

  const loadDiary = async () => {
    try {
      const diary = await diaryService.getDiaryById(Number(id));
      setTitle(diary.title || '');
      setContent(diary.content);
      setDiaryDate(diary.diaryDate);
      setMood(diary.mood);
      setWeather(diary.weather);
      setSelectedTagIds(diary.tags.map((tag) => tag.id));
      setImages(diary.images.map((img) => img.url));
      setIsPrivate(diary.isPrivate);

      // 保存初始值
      initialValuesRef.current = JSON.stringify({
        title: diary.title || '',
        content: diary.content,
        diaryDate: diary.diaryDate,
        mood: diary.mood,
        weather: diary.weather,
        tagIds: diary.tags.map((tag) => tag.id),
        images: diary.images.map((img) => img.url),
        isPrivate: diary.isPrivate,
      });
    } catch (error: any) {
      Alert.alert('错误', '加载日记失败');
      router.back();
    } finally {
      setInitialLoading(false);
    }
  };

  const hasUnsavedChanges = () => {
    const currentValues = JSON.stringify({
      title,
      content,
      diaryDate,
      mood,
      weather,
      tagIds: selectedTagIds,
      images,
      isPrivate,
    });
    return currentValues !== initialValuesRef.current;
  };

  const handleBack = () => {
    if (hasUnsavedChanges()) {
      Alert.alert('未保存', '有未保存的改动，确定离开吗？', [
        { text: '取消', style: 'cancel' },
        { text: '离开', style: 'destructive', onPress: () => router.back() },
      ]);
    } else {
      router.back();
    }
  };

  const handleEmotionDetection = async () => {
    try {
      const result = await aiService.analyzeEmotion(content.trim());
      setDetectedMood(result.mood);
      setShowEmotionBanner(true);
    } catch (error: any) {
      console.error('AI情感识别失败:', error);
    }
  };

  const applyDetectedMood = () => {
    if (detectedMood) {
      setMood(detectedMood);
      setShowEmotionBanner(false);
    }
  };

  const openPolishModal = () => {
    if (content.trim().length === 0) {
      Alert.alert('提示', '请先输入日记内容');
      return;
    }
    setOriginalContentForPolish(content);
    setShowPolishModal(true);
  };

  const handlePolish = async () => {
    try {
      setPolishing(true);
      const result = await aiService.polishDiary(content.trim(), polishStyle, polishLevel);
      setPolishedContent(result.polished);
      setShowPolishModal(false);
      setShowPolishResultModal(true);
    } catch (error: any) {
      console.error('AI润色失败:', error);
      Alert.alert('AI暂时不可用', '不影响正常保存');
    } finally {
      setPolishing(false);
    }
  };

  const adoptPolishedContent = () => {
    setContent(polishedContent);
    setShowPolishResultModal(false);
    Alert.alert('成功', '已采用润色后的内容');
  };

  const regeneratePolish = async () => {
    await handlePolish();
  };

  const loadAITagSuggestions = async () => {
    if (content.trim().length < 30 || hasRequestedTagSuggestions) {
      return;
    }
    try {
      setLoadingTagSuggestions(true);
      const existingTagNames = tags.map((tag) => tag.name);
      const suggestions = await aiService.suggestTags(content.trim(), existingTagNames);
      setAiTagSuggestions(suggestions);
      setHasRequestedTagSuggestions(true);
    } catch (error: any) {
      console.error('AI标签推荐失败:', error);
    } finally {
      setLoadingTagSuggestions(false);
    }
  };

  const createAndSelectTag = async (tagName: string) => {
    try {
      const newTag = await tagService.createTag({ name: tagName });
      setSelectedTagIds([...selectedTagIds, newTag.id]);
      if (aiTagSuggestions) {
        setAiTagSuggestions({
          ...aiTagSuggestions,
          newSuggestions: aiTagSuggestions.newSuggestions.filter((name) => name !== tagName),
        });
      }
    } catch (error: any) {
      Alert.alert('错误', '创建标签失败');
    }
  };

  const handleAddImage = async () => {
    try {
      const uri = await uploadService.pickSingleImage();
      if (uri) {
        setImages([...images, uri]);
      }
    } catch (error: any) {
      Alert.alert('错误', error.message);
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const isLocalImageUri = (uri: string) => {
    return /^(file|content|ph|assets-library):\/\//.test(uri);
  };

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert('提示', '请输入日记内容');
      return;
    }

    try {
      setLoading(true);

      let imageUrls: string[] = [];
      if (images.length > 0) {
        const localImages = images.filter(isLocalImageUri);
        const uploadedImages = localImages.length > 0
          ? await uploadService.uploadImages(localImages)
          : [];

        let uploadedIndex = 0;
        imageUrls = images
          .map((img) => {
            if (!isLocalImageUri(img)) {
              return img;
            }
            const uploaded = uploadedImages[uploadedIndex++];
            return uploaded?.url;
          })
          .filter((url): url is string => Boolean(url));
      }

      const updatedDiary = await diaryService.updateDiary(Number(id), {
        title: title.trim() || undefined,
        content: content.trim(),
        diaryDate,
        mood,
        weather,
        isPrivate,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      });

      updateDiary(updatedDiary);
      Alert.alert('成功', '日记已保存', [
        {
          text: '确定',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert('错误', error.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const wordCount = content.trim().length;

  if (initialLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C4872A" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#8A7A6A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑日记</Text>
          <View style={styles.headerRight}>
            {content.trim().length > 0 && (
              <TouchableOpacity onPress={openPolishModal} style={styles.polishButton}>
                <Text style={styles.polishButtonText}>✨ 润色</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleSave}
              disabled={loading || !content.trim()}
              style={[styles.saveButton, (!content.trim() || loading) && styles.saveButtonDisabled]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveText}>保存</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.dateSection}>
          <Ionicons name="calendar" size={20} color="#C4872A" />
          <Text style={styles.dateText}>{format(new Date(diaryDate), 'yyyy年MM月dd日')}</Text>
        </View>

        <TextInput
          style={styles.titleInput}
          placeholder="标题（可选）"
          placeholderTextColor={COLORS.textSecondary}
          value={title}
          onChangeText={setTitle}
          maxLength={100}
        />

        <View style={styles.contentInputWrapper}>
          <TextInput
            style={styles.contentInput}
            placeholder="记录此刻的心情..."
            placeholderTextColor={COLORS.textSecondary}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
          <Text style={styles.wordCountInside}>{wordCount} 字</Text>
        </View>

        {showEmotionBanner && detectedMood && (
          <View style={styles.emotionBanner}>
            <View style={styles.emotionLeft}>
              <Text style={styles.emotionLabel}>检测到情绪：</Text>
              <Text style={styles.emotionEmoji}>{MOOD_MAP[detectedMood].emoji}</Text>
              <Text style={styles.emotionName}>{MOOD_MAP[detectedMood].label}</Text>
            </View>
            <View style={styles.emotionRight}>
              <TouchableOpacity onPress={applyDetectedMood} style={styles.applyButton}>
                <Text style={styles.applyButtonText}>应用</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowEmotionBanner(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>心情</Text>
          </View>
          <MoodSelector selectedMood={mood} onSelect={setMood} />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>天气</Text>
          </View>
          <WeatherSelector selectedWeather={weather} onSelect={setWeather} />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>标签</Text>
            {content.trim().length >= 30 && !hasRequestedTagSuggestions && (
              <TouchableOpacity onPress={loadAITagSuggestions} style={styles.aiSuggestButton}>
                <Text style={styles.aiSuggestButtonText}>✨ AI推荐</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingTagSuggestions && (
            <View style={styles.aiTagLoading}>
              <ActivityIndicator size="small" color="#C4872A" />
              <Text style={styles.aiTagLoadingText}>AI正在分析...</Text>
            </View>
          )}

          {aiTagSuggestions && (
            <View style={styles.aiTagSection}>
              <Text style={styles.aiTagTitle}>✨ AI推荐标签</Text>
              <View style={styles.aiTagContainer}>
                {aiTagSuggestions.recommended.map((tagName) => {
                  const tag = tags.find((t) => t.name === tagName);
                  if (!tag) return null;
                  const isSelected = selectedTagIds.includes(tag.id);
                  return (
                    <TouchableOpacity
                      key={`rec-${tag.id}`}
                      style={[
                        styles.aiTagChip,
                        isSelected && styles.aiTagChipSelected,
                      ]}
                      onPress={() => {
                        if (isSelected) {
                          setSelectedTagIds(selectedTagIds.filter((id) => id !== tag.id));
                        } else {
                          setSelectedTagIds([...selectedTagIds, tag.id]);
                        }
                      }}
                    >
                      {tag.icon && <Text style={styles.aiTagIcon}>{tag.icon}</Text>}
                      <Text style={[styles.aiTagName, isSelected && styles.aiTagNameSelected]}>
                        {tag.name}
                      </Text>
                      {isSelected && <Text style={styles.aiTagCheck}>✓</Text>}
                    </TouchableOpacity>
                  );
                })}

                {aiTagSuggestions.newSuggestions.map((tagName) => (
                  <TouchableOpacity
                    key={`new-${tagName}`}
                    style={styles.aiTagChipNew}
                    onPress={() => createAndSelectTag(tagName)}
                  >
                    <Text style={styles.aiTagNameNew}>{tagName}</Text>
                    <Text style={styles.aiTagPlus}>+</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <TagSelector selectedTagIds={selectedTagIds} onSelect={setSelectedTagIds} />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>图片</Text>
          </View>
          <ImagePickerComponent
            images={images}
            onAddImage={handleAddImage}
            onRemoveImage={handleRemoveImage}
          />
        </View>

        <TouchableOpacity
          style={styles.privateToggle}
          onPress={() => setIsPrivate(!isPrivate)}
          activeOpacity={0.7}
        >
          <View style={styles.privateLeft}>
            <Ionicons
              name={isPrivate ? 'lock-closed' : 'lock-open'}
              size={20}
              color={isPrivate ? '#C4872A' : COLORS.textSecondary}
            />
            <Text style={[styles.privateText, isPrivate && styles.privateTextActive]}>
              {isPrivate ? '私密日记' : '公开日记'}
            </Text>
          </View>
          <View
            style={[styles.switchTrack, isPrivate && styles.switchTrackActive]}
          >
            <View
              style={[styles.switchThumb, isPrivate && styles.switchThumbActive]}
            />
          </View>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.wordCountText}>字数: {wordCount}</Text>
        </View>
      </ScrollView>

      {/* AI 润色风格选择 Modal */}
      <Modal
        visible={showPolishModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPolishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.polishModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✨ AI润色</Text>
              <TouchableOpacity onPress={() => setShowPolishModal(false)}>
                <Ionicons name="close" size={24} color="#1C1A17" />
              </TouchableOpacity>
            </View>

            <Text style={styles.polishLabel}>选择润色风格</Text>
            <View style={styles.styleGrid}>
              {[
                { id: 'literary', label: '文学散文', desc: '细腻优美' },
                { id: 'casual', label: '自然口语', desc: '轻松自然' },
                { id: 'concise', label: '简洁克制', desc: '去除冗余' },
                { id: 'classical', label: '古典诗意', desc: '典雅含蓄' },
              ].map((style) => (
                <TouchableOpacity
                  key={style.id}
                  style={[
                    styles.styleOption,
                    polishStyle === style.id && styles.styleOptionSelected,
                  ]}
                  onPress={() => setPolishStyle(style.id as any)}
                >
                  <Text style={[styles.styleLabel, polishStyle === style.id && styles.styleLabelSelected]}>
                    {style.label}
                  </Text>
                  <Text style={styles.styleDesc}>{style.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.polishLabel}>润色程度</Text>
            <View style={styles.levelRow}>
              {[
                { id: 'light', label: '微调' },
                { id: 'moderate', label: '适中' },
                { id: 'heavy', label: '重写' },
              ].map((level) => (
                <TouchableOpacity
                  key={level.id}
                  style={[
                    styles.levelOption,
                    polishLevel === level.id && styles.levelOptionSelected,
                  ]}
                  onPress={() => setPolishLevel(level.id as any)}
                >
                  <Text style={[styles.levelLabel, polishLevel === level.id && styles.levelLabelSelected]}>
                    {level.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.startPolishButton}
              onPress={handlePolish}
              disabled={polishing}
            >
              {polishing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.startPolishButtonText}>✨ 开始润色</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* AI 润色结果 Modal */}
      <Modal
        visible={showPolishResultModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowPolishResultModal(false)}
      >
        <View style={styles.resultModalContainer}>
          <View style={styles.resultModalHeader}>
            <Text style={styles.resultModalTitle}>润色结果</Text>
            <TouchableOpacity onPress={() => setShowPolishResultModal(false)}>
              <Ionicons name="close" size={28} color="#1C1A17" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.resultModalContent}>
            <Text style={styles.resultLabel}>原文</Text>
            <View style={styles.resultBox}>
              <Text style={styles.resultText}>{originalContentForPolish}</Text>
            </View>

            <Text style={[styles.resultLabel, styles.resultLabelPolished]}>润色后</Text>
            <View style={[styles.resultBox, styles.resultBoxPolished]}>
              <Text style={styles.resultText}>{polishedContent}</Text>
            </View>
          </ScrollView>

          <View style={styles.resultModalFooter}>
            <TouchableOpacity style={styles.regenerateButton} onPress={regeneratePolish}>
              <Text style={styles.regenerateButtonText}>↺ 重新生成</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.adoptButton} onPress={adoptPolishedContent}>
              <Text style={styles.adoptButtonText}>✓ 采用润色</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// 样式直接复用 add.tsx 的样式（为节省空间，这里引用相同的样式定义）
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
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2420',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  polishButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FDF3E3',
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  polishButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#C4872A',
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#C4872A',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 8,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  titleInput: {
    fontSize: 22,
    fontWeight: '600',
    color: COLORS.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    marginBottom: 1,
  },
  contentInput: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 24,
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 42,
    minHeight: 200,
  },
  contentInputWrapper: {
    position: 'relative',
    backgroundColor: COLORS.white,
    marginBottom: 16,
  },
  wordCountInside: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    fontSize: 12,
    color: '#8A7040',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  section: {
    marginBottom: 16,
    backgroundColor: COLORS.white,
    paddingVertical: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  privateToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: COLORS.white,
    marginBottom: 16,
  },
  privateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  privateText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  privateTextActive: {
    color: '#C4872A',
    fontWeight: '600',
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  switchTrackActive: {
    backgroundColor: '#C4872A',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  switchThumbActive: {
    alignSelf: 'flex-end',
  },
  footer: {
    display: 'none',
    padding: 16,
    alignItems: 'center',
  },
  wordCountText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // AI情感识别
  emotionBanner: {
    backgroundColor: '#FDF3E3',
    borderRadius: 8,
    padding: 10,
    marginHorizontal: 16,
    marginTop: -8,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emotionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emotionLabel: {
    fontSize: 13,
    color: '#8A7040',
  },
  emotionEmoji: {
    fontSize: 16,
  },
  emotionName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C4872A',
  },
  emotionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  applyButton: {
    backgroundColor: '#C4872A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  applyButtonText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  closeButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#8A7040',
  },

  // AI标签推荐
  aiSuggestButton: {
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FDF3E3',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C4872A',
  },
  aiSuggestButtonText: {
    fontSize: 11,
    color: '#C4872A',
    fontWeight: '500',
  },
  aiTagLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginHorizontal: 16,
  },
  aiTagLoadingText: {
    fontSize: 13,
    color: '#8A7040',
  },
  aiTagSection: {
    backgroundColor: '#FDF3E3',
    borderRadius: 8,
    padding: 10,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  aiTagTitle: {
    fontSize: 11,
    color: '#C4872A',
    fontWeight: '600',
    marginBottom: 6,
  },
  aiTagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  aiTagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
  },
  aiTagChipSelected: {
    backgroundColor: '#FDF3E3',
    borderColor: '#C4872A',
  },
  aiTagIcon: {
    fontSize: 12,
  },
  aiTagName: {
    fontSize: 12,
    color: '#8A7040',
  },
  aiTagNameSelected: {
    color: '#C4872A',
    fontWeight: '600',
  },
  aiTagCheck: {
    fontSize: 12,
    color: '#C4872A',
  },
  aiTagChipNew: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#C4872A',
    borderStyle: 'dashed',
  },
  aiTagNameNew: {
    fontSize: 12,
    color: '#8A7040',
  },
  aiTagPlus: {
    fontSize: 14,
    color: '#C4872A',
    fontWeight: '600',
  },

  // AI润色Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  polishModalContent: {
    backgroundColor: '#FAF7F2',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingBottom: 32,
    paddingHorizontal: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1A17',
  },
  polishLabel: {
    fontSize: 13,
    color: '#8A7040',
    marginBottom: 8,
    marginTop: 12,
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  styleOption: {
    width: '48%',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
  },
  styleOptionSelected: {
    backgroundColor: '#FDF3E3',
    borderColor: '#C4872A',
  },
  styleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1A17',
    marginBottom: 2,
  },
  styleLabelSelected: {
    color: '#C4872A',
  },
  styleDesc: {
    fontSize: 11,
    color: '#8A7040',
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  levelOption: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
    alignItems: 'center',
  },
  levelOptionSelected: {
    backgroundColor: '#C4872A',
    borderColor: '#C4872A',
  },
  levelLabel: {
    fontSize: 13,
    color: '#8A7040',
  },
  levelLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  startPolishButton: {
    backgroundColor: '#C4872A',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  startPolishButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // 润色结果Modal
  resultModalContainer: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  resultModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  resultModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1A17',
  },
  resultModalContent: {
    flex: 1,
    padding: 16,
  },
  resultLabel: {
    fontSize: 12,
    color: '#8A7040',
    marginBottom: 8,
    fontWeight: '500',
  },
  resultLabelPolished: {
    color: '#C4872A',
    marginTop: 16,
  },
  resultBox: {
    backgroundColor: '#F5F0E8',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
  },
  resultBoxPolished: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  resultText: {
    fontSize: 14,
    color: '#1C1A17',
    lineHeight: 22,
  },
  resultModalFooter: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E8DDD0',
  },
  regenerateButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#C4872A',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  regenerateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#C4872A',
  },
  adoptButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#C4872A',
    alignItems: 'center',
  },
  adoptButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
