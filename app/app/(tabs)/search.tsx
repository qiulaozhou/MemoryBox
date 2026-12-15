import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../services/api';
import aiService from '../../services/ai.service';
import { useTagStore } from '../../store/tag.store';
import tagService from '../../services/tag.service';
import { SearchResult, ChatMessage, MOOD_MAP } from '../../types/diary.types';
import qs from 'qs';

// 配置axios序列化数组参数
api.defaults.paramsSerializer = (params) => {
  return qs.stringify(params, { arrayFormat: 'repeat' });
};

// ─── 高亮文本组件 ───
interface HighlightTextProps {
  text: string | null;
}

function HighlightText({ text }: HighlightTextProps) {
  if (!text) return <Text style={styles.cardContent}>-</Text>;

  const regex = /<em>(.*?)<\/em>/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // 添加匹配前的普通文本
    if (match.index > lastIndex) {
      parts.push(
        <Text key={`normal-${lastIndex}`} style={styles.cardContent}>
          {text.substring(lastIndex, match.index)}
        </Text>
      );
    }
    // 添加高亮文本
    parts.push(
      <Text key={`highlight-${match.index}`} style={styles.highlightText}>
        {match[1]}
      </Text>
    );
    lastIndex = match.index + match[0].length;
  }

  // 添加剩余的普通文本
  if (lastIndex < text.length) {
    parts.push(
      <Text key={`normal-${lastIndex}`} style={styles.cardContent}>
        {text.substring(lastIndex)}
      </Text>
    );
  }

  return <Text>{parts}</Text>;
}

// ─── 主组件 ───
export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tags, setTags } = useTagStore();

  // Tab状态
  const [activeTab, setActiveTab] = useState<'search' | 'ai'>('search');

  // ──────── 搜索Tab状态 ────────
  const [keyword, setKeyword] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [selectedMood, setSelectedMood] = useState<string | undefined>();
  const [showFavoritedOnly, setShowFavoritedOnly] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // ──────── AI问答Tab状态 ────────
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<
    {
      role: 'user' | 'assistant' | 'thinking';
      content: string;
    }[]
  >([]);
  const flatListRef = useRef<FlatList>(null);

  // 全部10种心情
  const allMoods = [
    'happy',
    'calm',
    'moved',
    'sad',
    'annoyed',
    'excited',
    'tired',
    'thinking',

    'anxious',
    'bliss',
  ];

  useEffect(() => {
    loadTags();
    loadSearchHistory();
  }, []);

  const loadTags = async () => {
    try {
      const fetchedTags = await tagService.getUserTags();
      setTags(fetchedTags);
    } catch (error) {
      console.error('加载标签失败:', error);
    }
  };

  // ──────── 搜索历史管理 ────────
  const loadSearchHistory = async () => {
    try {
      const history = await AsyncStorage.getItem('search_history');
      if (history) {
        setSearchHistory(JSON.parse(history));
      }
    } catch (error) {
      console.error('加载搜索历史失败:', error);
    }
  };

  const saveSearchHistory = async (query: string) => {
    try {
      const trimmed = query.trim();
      if (!trimmed) return;

      let history = [...searchHistory];
      // 移除重复项
      history = history.filter((item) => item !== trimmed);
      // 添加到开头
      history.unshift(trimmed);
      // 保留最近10条
      history = history.slice(0, 10);

      setSearchHistory(history);
      await AsyncStorage.setItem('search_history', JSON.stringify(history));
    } catch (error) {
      console.error('保存搜索历史失败:', error);
    }
  };

  const deleteHistoryItem = async (item: string) => {
    try {
      const history = searchHistory.filter((h) => h !== item);
      setSearchHistory(history);
      await AsyncStorage.setItem('search_history', JSON.stringify(history));
    } catch (error) {
      console.error('删除搜索历史失败:', error);
    }
  };

  const clearSearchHistory = async () => {
    try {
      setSearchHistory([]);
      await AsyncStorage.removeItem('search_history');
    } catch (error) {
      console.error('清空搜索历史失败:', error);
    }
  };

  const handleHistoryItemPress = (item: string) => {
    setKeyword(item);
    setShowHistory(false);
    handleSearch(item);
  };

  // ──────── 搜索功能 ────────
  const handleSearch = async (queryText?: string) => {
    const searchText = queryText || keyword.trim();
    if (!searchText && selectedTagIds.length === 0 && !selectedMood && !showFavoritedOnly) {
      return;
    }

    try {
      setSearchLoading(true);
      setSearched(true);

      if (searchText) {
        await saveSearchHistory(searchText);
      }

      const params: any = {
        page: 1,
        size: 20,
      };
      if (searchText) params.keyword = searchText;
      if (selectedTagIds.length > 0) params.tagIds = selectedTagIds;
      if (selectedMood) params.mood = selectedMood;
      if (showFavoritedOnly) params.isFavorited = true;

      const response = await api.get('/search', { params });
      setSearchResults(response.data.data.records || []);
    } catch (error: any) {
      console.error('搜索失败:', error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleClearSearch = () => {
    setKeyword('');
    setSelectedTagIds([]);
    setSelectedMood(undefined);
    setShowFavoritedOnly(false);
    setSearchResults([]);
    setSearched(false);
  };

  const toggleTag = (tagId: number) => {
    if (selectedTagIds.includes(tagId)) {
      setSelectedTagIds(selectedTagIds.filter((id) => id !== tagId));
    } else {
      setSelectedTagIds([...selectedTagIds, tagId]);
    }
  };

  // ──────── AI问答功能 ────────
  const handleSendAIMessage = async (presetMessage?: string) => {
    const message = (presetMessage ?? aiInput).trim();
    if (!message) return;

    // 添加用户消息
    const userMessage = { role: 'user' as const, content: message };
    setAiMessages((prev) => [...prev, userMessage]);
    setAiInput('');

    // 添加思考中状态
    const thinkingMessage = { role: 'thinking' as const, content: '' };
    setAiMessages((prev) => [...prev, thinkingMessage]);

    // 滚动到底部
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      // 构建历史记录（最近10条，不包括thinking）
      const history: ChatMessage[] = [...aiMessages, userMessage]
        .filter((m) => m.role !== 'thinking')
        .slice(-10)
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      const response = await aiService.chatWithAI(message, history);

      // 移除思考中，添加AI回复
      setAiMessages((prev) => {
        const withoutThinking = prev.filter((m) => m.role !== 'thinking');
        return [
          ...withoutThinking,
          {
            role: 'assistant' as const,
            content: response.answer,
          },
        ];
      });

      // 滚动到底部
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error: any) {
      console.error('AI对话失败:', error);
      // 移除思考中，添加错误消息
      setAiMessages((prev) => {
        const withoutThinking = prev.filter((m) => m.role !== 'thinking');
        return [
          ...withoutThinking,
          {
            role: 'assistant' as const,
            content: '网络出错，请重试',
          },
        ];
      });
    }
  };

  const handleExampleQuestion = (question: string) => {
    void handleSendAIMessage(question);
  };

  // ──────── 渲染函数 ────────
  const renderSearchTab = () => (
    <View style={styles.tabContent}>
      {/* 搜索框 */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8A7A6A" />
          <TextInput
            style={styles.searchInput}
            placeholder="搜索标题或内容..."
            placeholderTextColor="#8A7A6A"
            value={keyword}
            onChangeText={setKeyword}
            onFocus={() => setShowHistory(keyword.trim() === '')}
            onBlur={() => setTimeout(() => setShowHistory(false), 200)}
            returnKeyType="search"
            onSubmitEditing={() => handleSearch()}
          />
          {keyword !== '' && (
            <TouchableOpacity onPress={() => setKeyword('')} style={styles.clearIconButton}>
              <Ionicons name="close-circle" size={20} color="#8A7A6A" />
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={styles.searchIconButton}
            onPress={() => handleSearch()}
          >
            <LinearGradient
              colors={['#C4872A', '#A06820']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.searchIconGradient}
            >
              <Ionicons name="search" size={18} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <TouchableOpacity 
          style={[styles.filterToggleButton, showFilters && styles.filterToggleButtonActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Ionicons 
            name={showFilters ? "funnel" : "funnel-outline"} 
            size={20} 
            color={showFilters ? "#C4872A" : "#8A7A6A"} 
          />
          {(selectedTagIds.length > 0 || selectedMood || showFavoritedOnly) && (
            <View style={styles.filterBadge} />
          )}
        </TouchableOpacity>
      </View>

      {/* 搜索历史 */}
      {showHistory && searchHistory.length > 0 && (
        <View style={styles.historyContainer}>
          {searchHistory.map((item) => (
            <TouchableOpacity
              key={item}
              style={styles.historyItem}
              onPress={() => handleHistoryItemPress(item)}
            >
              <Ionicons name="time-outline" size={18} color="#8A7A6A" />
              <Text style={styles.historyText}>{item}</Text>
              <TouchableOpacity
                onPress={() => deleteHistoryItem(item)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={18} color="#8A7A6A" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.clearHistoryButton} onPress={clearSearchHistory}>
            <Text style={styles.clearHistoryText}>清空历史</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 筛选条件 */}
      {showFilters && (
      <View style={styles.filters}>
        {/* 标签筛选 */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>标签</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipList}
          >
            {tags.map((tag) => {
              const isSelected = selectedTagIds.includes(tag.id);
              return (
                <TouchableOpacity
                  key={tag.id}
                  style={[
                    styles.filterChip,
                    isSelected && {
                      backgroundColor: tag.color + '20',
                      borderColor: tag.color,
                    },
                  ]}
                  onPress={() => toggleTag(tag.id)}
                >
                  {tag.icon && <Text style={styles.chipIcon}>{tag.icon}</Text>}
                  <Text style={[styles.chipText, isSelected && { color: tag.color }]}>
                    {tag.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {tags.length === 0 && <Text style={styles.emptyText}>暂无标签</Text>}
          </ScrollView>
        </View>

        {/* 心情筛选 */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>心情</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodScrollContent}
          >
            {allMoods.map((mood) => (
              <TouchableOpacity
                key={mood}
                style={[
                  styles.moodChip,
                  selectedMood === mood && styles.moodChipActive,
                ]}
                onPress={() => setSelectedMood(selectedMood === mood ? undefined : mood)}
              >
                <Text style={styles.moodEmoji}>{MOOD_MAP[mood as keyof typeof MOOD_MAP].emoji}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 底部行：收藏筛选 + 清除按钮 */}
        <View style={styles.bottomRow}>
          <TouchableOpacity
            style={styles.favoriteFilter}
            onPress={() => setShowFavoritedOnly(!showFavoritedOnly)}
          >
            <Ionicons
              name={showFavoritedOnly ? 'heart' : 'heart-outline'}
              size={18}
              color={showFavoritedOnly ? '#C4872A' : '#8A7A6A'}
            />
            <Text
              style={[
                styles.favoriteText,
                showFavoritedOnly && { color: '#C4872A', fontWeight: '600' },
              ]}
            >
              收藏
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.clearButton} onPress={handleClearSearch}>
            <Text style={styles.clearButtonText}>清除筛选</Text>
          </TouchableOpacity>
        </View>
      </View>
      )}

      {/* 搜索结果 */}
      <View style={styles.results}>
        {searchLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#C4872A" />
          </View>
        ) : searched ? (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultCard}
                onPress={() => router.push(`/diary/${item.id}` as any)}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardDate}>
                    {new Date(item.diaryDate).toLocaleDateString('zh-CN')}
                  </Text>
                  {item.mood && (
                    <Text style={styles.cardMood}>
                      {MOOD_MAP[item.mood as keyof typeof MOOD_MAP]?.emoji || ''}
                    </Text>
                  )}
                </View>
                <Text style={styles.cardTitle}>
                  <HighlightText text={item.highlightTitle || item.title || '无标题'} />
                </Text>
                <Text style={styles.cardContent} numberOfLines={2}>
                  <HighlightText text={item.highlightContent || item.content} />
                </Text>
                {item.tags.length > 0 && (
                  <View style={styles.cardTags}>
                    {item.tags.slice(0, 3).map((tag) => (
                      <View key={tag.id} style={styles.cardTag}>
                        {tag.icon && <Text style={styles.cardTagIcon}>{tag.icon}</Text>}
                        <Text style={styles.cardTagText}>{tag.name}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.resultsList}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyEmoji}>🔍</Text>
                <Text style={styles.emptyTitle}>没有找到相关日记</Text>
              </View>
            }
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyTitle}>搜索你的日记</Text>
            <Text style={styles.emptySubtitle}>使用关键词或筛选条件查找</Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderAITab = () => (
    <KeyboardAvoidingView
      style={styles.aiContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* 消息列表 */}
      <FlatList
        ref={flatListRef}
        data={aiMessages}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => {
          if (item.role === 'thinking') {
            return <ThinkingBubble />;
          }

          if (item.role === 'user') {
            return <UserMessage message={item.content} />;
          }

          return (
            <View>
              <AssistantMessage message={item.content} />
            </View>
          );
        }}
        contentContainerStyle={styles.aiMessagesList}
        ListHeaderComponent={
          aiMessages.length === 0 ? (
            <View style={styles.welcomeCard}>
              <Text style={styles.welcomeIcon}>📦</Text>
              <Text style={styles.welcomeTitle}>你好！我是你的记忆助手</Text>
              <Text style={styles.welcomeSubtitle}>可以用自然语言问我关于你的日记</Text>
              <View style={styles.exampleQuestions}>
                <TouchableOpacity
                  style={styles.exampleQuestion}
                  onPress={() => handleExampleQuestion('去年我去哪里旅游了？')}
                >
                  <Text style={styles.exampleQuestionText}>去年我去哪里旅游了？</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.exampleQuestion}
                  onPress={() => handleExampleQuestion('我上次难过是什么时候？')}
                >
                  <Text style={styles.exampleQuestionText}>我上次难过是什么时候？</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.exampleQuestion}
                  onPress={() => handleExampleQuestion('我最近写了什么日记？')}
                >
                  <Text style={styles.exampleQuestionText}>我最近写了什么日记？</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null
        }
      />

      {/* 输入区域 */}
      <View style={[styles.aiInputContainer, { paddingBottom: 8 }]}>
        <TextInput
          style={styles.aiInput}
          placeholder="问问你的记忆..."
          placeholderTextColor="#8A7A6A"
          value={aiInput}
          onChangeText={setAiInput}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[
            styles.aiSendButton,
            aiInput.trim().length === 0 && styles.aiSendButtonDisabled,
          ]}
          onPress={handleSendAIMessage}
          disabled={aiInput.trim().length === 0}
        >
          <Ionicons name="arrow-up" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const formatHeaderDate = () => {
    const today = new Date();
    return `${today.getMonth() + 1}月${today.getDate()}日`;
  };

  return (
    <View style={styles.container}>
      {/* Header - 与回忆页样式一致 */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>搜索</Text>
        <Text style={styles.headerDate}>{formatHeaderDate()}</Text>
      </View>

      {/* Tab 切换 */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'search' && styles.tabActive]}
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.tabTextActive]}>
            🔍 搜索
          </Text>
          {activeTab === 'search' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ai' && styles.tabActive]}
          onPress={() => setActiveTab('ai')}
        >
          <Text style={[styles.tabText, activeTab === 'ai' && styles.tabTextActive]}>
            🤖 AI问答
          </Text>
          {activeTab === 'ai' && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Tab 内容 */}
      {activeTab === 'search' ? renderSearchTab() : renderAITab()}
    </View>
  );
}

// ─── AI消息组件 ───
function UserMessage({ message }: { message: string }) {
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[styles.userMessageContainer, { transform: [{ translateX: slideAnim }] }]}>
      <View style={styles.userBubble}>
        <Text style={styles.userText}>{message}</Text>
      </View>
    </Animated.View>
  );
}

function AssistantMessage({ message }: { message: string }) {
  return (
    <View style={styles.assistantMessageContainer}>
      <View style={styles.assistantBubble}>
        <Text style={styles.assistantText}>{message}</Text>
      </View>
    </View>
  );
}

function ThinkingBubble() {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    animate(dot1, 0);
    animate(dot2, 200);
    animate(dot3, 400);
  }, []);

  return (
    <View style={styles.assistantMessageContainer}>
      <View style={styles.thinkingBubble}>
        <Animated.View style={[styles.thinkingDot, { opacity: dot1 }]} />
        <Animated.View style={[styles.thinkingDot, { opacity: dot2 }]} />
        <Animated.View style={[styles.thinkingDot, { opacity: dot3 }]} />
      </View>
    </View>
  );
}

// ─── 样式 ───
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

  // ─── Tab切换 ───
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    position: 'relative',
  },
  tabActive: {},
  tabText: {
    fontSize: 15,
    color: '#8A7A6A',
  },
  tabTextActive: {
    color: '#C4872A',
    fontWeight: '600',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#C4872A',
  },
  tabContent: {
    flex: 1,
  },

  // ─── 搜索Tab ───
  searchBarContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F0E8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#2C2420',
  },
  clearIconButton: {
    padding: 4,
  },
  searchIconButton: {
    marginLeft: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  searchIconGradient: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterToggleButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F0E8',
    borderWidth: 1,
    borderColor: '#E8DDD0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterToggleButtonActive: {
    backgroundColor: '#FDF3E3',
    borderColor: '#C4872A',
  },
  filterBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C4872A',
  },

  // 搜索历史
  historyContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0E8',
  },
  historyText: {
    flex: 1,
    fontSize: 14,
    color: '#2C2420',
  },
  clearHistoryButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  clearHistoryText: {
    fontSize: 13,
    color: '#C4872A',
    fontWeight: '500',
  },

  // 筛选
  filters: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 4,
    borderBottomColor: '#F5F0E8',
  },
  filterSection: {
    marginBottom: 10,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8A7A6A',
    marginBottom: 6,
  },
  chipList: {
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
    backgroundColor: '#FFFFFF',
    gap: 4,
  },
  chipIcon: {
    fontSize: 12,
  },
  chipText: {
    fontSize: 12,
    color: '#2C2420',
  },
  moodScrollContent: {
    gap: 8,
  },
  moodChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodChipActive: {
    borderColor: '#C4872A',
    backgroundColor: '#FDF3E3',
  },
  moodEmoji: {
    fontSize: 20,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  favoriteFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  favoriteText: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  clearButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8A7A6A',
  },

  // 搜索结果
  results: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultsList: {
    padding: 16,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 11,
    color: '#8A7A6A',
  },
  cardMood: {
    fontSize: 18,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C2420',
    marginBottom: 6,
  },
  cardContent: {
    fontSize: 13,
    color: '#5A5248',
    lineHeight: 20,
  },
  highlightText: {
    color: '#C4872A',
    fontWeight: '700',
  },
  cardTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  cardTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#FDF3E3',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  cardTagIcon: {
    fontSize: 11,
  },
  cardTagText: {
    fontSize: 11,
    color: '#C4872A',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C2420',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#8A7A6A',
  },
  emptyText: {
    fontSize: 13,
    color: '#8A7A6A',
    paddingHorizontal: 16,
  },

  // ─── AI问答Tab ───
  aiContainer: {
    flex: 1,
  },
  aiMessagesList: {
    padding: 16,
  },
  welcomeCard: {
    backgroundColor: '#FDF3E3',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  welcomeIcon: {
    fontSize: 40,
    textAlign: 'center',
    marginBottom: 10,
  },
  welcomeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C2420',
    textAlign: 'center',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 12,
    color: '#8A7A6A',
    textAlign: 'center',
    marginBottom: 16,
  },
  exampleQuestions: {
    gap: 8,
  },
  exampleQuestion: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  exampleQuestionText: {
    fontSize: 13,
    color: '#2C2420',
  },

  // 用户消息
  userMessageContainer: {
    alignSelf: 'flex-end',
    maxWidth: '75%',
    marginBottom: 12,
  },
  userBubble: {
    backgroundColor: '#C4872A',
    borderRadius: 16,
    borderTopRightRadius: 4,
    padding: 12,
  },
  userText: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
  },

  // AI消息
  assistantMessageContainer: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    marginBottom: 12,
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  assistantText: {
    fontSize: 13,
    color: '#2C2420',
    lineHeight: 20,
  },

  // 思考中
  thinkingBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8DDD0',
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  thinkingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C4872A',
  },

  // AI输入区
  aiInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E8DDD0',
    gap: 10,
  },
  aiInput: {
    flex: 1,
    fontSize: 14,
    color: '#2C2420',
    backgroundColor: '#F5F0E8',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 80,
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  aiSendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#C4872A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiSendButtonDisabled: {
    backgroundColor: '#E8DDD0',
  },
});
