import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../services/api';
import SettingsRow from '../../components/settings/SettingsRow';
import { UserSettings } from '../../types/diary.types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REMIND_TIME_OPTIONS = ['20:00', '21:00', '22:00', '23:00'];

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setUser, logout: clearAuth } = useAuthStore();

  const [settings, setSettings] = useState<UserSettings>({
    notifyOnThisDay: true,
    notifyWriteReminder: false,
    remindTime: '21:00',
    defaultPrivate: false,
    encryptContent: false,
    theme: 'light',
    language: 'zh-CN',
    aiPolishStyle: 'literary',
    aiPolishLevel: 'moderate',
    aiEmotionAuto: true,
    aiTagSuggest: true,
  });

  const [diaryCount, setDiaryCount] = useState(0);
  const [tagCount, setTagCount] = useState(0);
  const [trashCount, setTrashCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const formatRemindTime = (time?: string) => {
    if (!time) return '';
    const match = /^(\d{1,2}):(\d{2})/.exec(time);
    if (!match) return time;
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  };

  const getWriteReminderSubtitle = () => {
    if (!settings.notifyWriteReminder) return '已关闭';
    const displayTime = formatRemindTime(settings.remindTime);
    return displayTime ? `晚 ${displayTime}` : '未设置';
  };

  const updateReminderSettings = async (partial: Partial<UserSettings>) => {
    const previous = settings;
    setSettings((prev) => ({ ...prev, ...partial }));
    try {
      await api.put('/user/settings', partial);
    } catch (error) {
      console.error('保存提醒设置失败:', error);
      setSettings(previous);
      Alert.alert('设置保存失败', '请重试');
    }
  };

  const handleRemindTimePress = () => {
    const current = formatRemindTime(settings.remindTime);
    Alert.alert('写日记提醒', '选择提醒时间', [
      ...REMIND_TIME_OPTIONS.map((time) => ({
        text: `${current === time && settings.notifyWriteReminder ? '✓ ' : ''}晚 ${time}`,
        onPress: () => updateReminderSettings({ remindTime: time, notifyWriteReminder: true }),
      })),
      {
        text: '关闭提醒',
        style: 'destructive' as const,
        onPress: () => updateReminderSettings({ notifyWriteReminder: false }),
      },
      { text: '取消', style: 'cancel' as const },
    ]);
  };

  const loadData = useCallback(async () => {
    try {
      // 并行请求用户信息、设置和统计数据
      const [profileRes, settingsRes, statsRes, tagsRes, trashRes] = await Promise.allSettled([
        api.get('/user/profile'),
        api.get('/user/settings'),
        api.get('/stats/overview'),
        api.get('/tags'),
        api.get('/diaries/trash', { params: { page: 1, size: 1 } }),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value.data.data) {
        setUser(profileRes.value.data.data);
      }

      if (settingsRes.status === 'fulfilled' && settingsRes.value.data.data) {
        setSettings(settingsRes.value.data.data);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value.data.data) {
        setDiaryCount(statsRes.value.data.data.totalDiaries || 0);
      }

      if (tagsRes.status === 'fulfilled' && tagsRes.value.data.data) {
        setTagCount(tagsRes.value.data.data.length || 0);
      }

      if (trashRes.status === 'fulfilled' && trashRes.value.data.data) {
        setTrashCount(trashRes.value.data.data.total || trashRes.value.data.data.records?.length || 0);
      }
    } catch (error) {
      console.error('加载个人信息失败:', error);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  // 每次页面获得焦点时刷新数据（如从标签页返回后更新标签数等）
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSwitchChange = async (key: keyof UserSettings | 'privacyLock', value: boolean) => {
    try {
      if (key === 'privacyLock') {
        // 开启隐私锁时先检查是否已设置 PIN 码
        if (value) {
          const { data } = await api.get<{ code: number; data: { hasPin: boolean; privacyLock: boolean } }>('/auth/pin/status');
          const hasPin = data?.data?.hasPin;
          if (!hasPin) {
            Alert.alert(
              '未设置 PIN 码',
              '请先到个人资料编辑页设置 PIN 码后再开启隐私锁',
              [
                { text: '取消', style: 'cancel' },
                { text: '去设置', onPress: () => router.push('/profile/edit' as any) },
              ]
            );
            return;
          }
        }
        if (user) {
          setUser({ ...user, privacyLock: value });
        }
        await api.put('/auth/profile', { privacyLock: value });
      } else {
        // 乐观更新设置
        setSettings((prev) => ({ ...prev, [key]: value }));
        await api.put('/user/settings', { [key]: value });
      }
    } catch (error) {
      console.error('保存设置失败:', error);
      // 回滚
      if (key === 'privacyLock') {
        if (user) {
          setUser({ ...user, privacyLock: !value });
        }
      } else {
        setSettings((prev) => ({ ...prev, [key]: !value }));
      }
      Alert.alert('设置保存失败', '请重试');
    }
  };

  const handleLogout = async () => {
    Alert.alert('退出登录', '确定要退出吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post('/auth/logout');
          } catch (error) {
            console.error('退出登录失败:', error);
          } finally {
            clearAuth();
            // 清除本地存储
            AsyncStorage.clear(); 
            // 跳转到登录页
            router.replace('/auth/login');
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

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 顶部用户信息区 */}
        <View style={[styles.userSection, { paddingTop: insets.top + 12 }]}>
          <View style={styles.userInfo}>
            {/* 头像 */}
            <View style={styles.avatarContainer}>
              {user?.avatarUrl ? (
                <Image
                  source={{ uri: user.avatarUrl }}
                  style={styles.avatar}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient colors={['#C4872A', '#A06820']} style={styles.avatar}>
                  <Text style={styles.avatarEmoji}>
                    {user?.nickname?.charAt(0) || '🧑'}
                  </Text>
                </LinearGradient>
              )}
              <View style={styles.avatarBadge}>
                <Text style={styles.avatarBadgeIcon}>📷</Text>
              </View>
            </View>

            {/* 用户信息 */}
            <View style={styles.userDetails}>
              <Text style={styles.nickname}>{user?.nickname || '记录者'}</Text>
              <Text style={styles.contact}>{user?.email || user?.phone || '未设置'}</Text>
              <View style={styles.diaryCountBadge}>
                <Text style={styles.diaryCountText}>📖 共{diaryCount}篇</Text>
              </View>
            </View>

            {/* 编辑按钮 */}
            <TouchableOpacity
              onPress={() => router.push('/profile/edit' as any)}
              style={styles.editButton}
            >
              <Text style={styles.editButtonText}>编辑</Text>
            </TouchableOpacity>
          </View>

          {/* 分隔线 */}
          <View style={styles.separator} />
        </View>

        {/* 快捷功能区 */}
        <View style={styles.quickAccessSection}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => router.push('/stats' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.quickIcon}>📊</Text>
            <Text style={styles.quickTitle}>数据统计</Text>
            {diaryCount > 0 && (
              <Text style={styles.quickValue}>{diaryCount}篇</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => router.push('/tags' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.quickIcon}>🏷️</Text>
            <Text style={styles.quickTitle}>标签管理</Text>
            {tagCount > 0 && (
              <Text style={styles.quickValue}>{tagCount}个标签</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => router.push('/diary/trash' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.quickIcon}>🗑️</Text>
            <Text style={styles.quickTitle}>回收站</Text>
            {trashCount > 0 && (
              <Text style={styles.quickValue}>{trashCount}条</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* 设置分组 */}
        {/* 分组1: 隐私与安全 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>隐私与安全</Text>
          <View style={styles.card}>
            <SettingsRow
              icon="🔒"
              title="隐私锁"
              subtitle="PIN码 · 生物识别"
              rightElement={
                <Switch
                  value={user?.privacyLock || false}
                  onValueChange={(value) => handleSwitchChange('privacyLock', value)}
                  trackColor={{ false: '#E8DDD0', true: '#C4872A' }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <SettingsRow
              icon="🔐"
              title="日记加密"
              subtitle="内容加密存储"
              rightElement={
                <Switch
                  value={settings.encryptContent}
                  onValueChange={(value) => handleSwitchChange('encryptContent', value)}
                  trackColor={{ false: '#E8DDD0', true: '#C4872A' }}
                  thumbColor="#FFFFFF"
                />
              }
              isLast
            />
          </View>
        </View>

        {/* 分组2: 通知 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>通知</Text>
          <View style={styles.card}>
            <SettingsRow
              icon="🔔"
              title="回忆提醒"
              subtitle="每日推送那年今日"
              rightElement={
                <Switch
                  value={settings.notifyOnThisDay}
                  onValueChange={(value) => handleSwitchChange('notifyOnThisDay', value)}
                  trackColor={{ false: '#E8DDD0', true: '#C4872A' }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <SettingsRow
              icon="⏰"
              title="写日记提醒"
              subtitle={getWriteReminderSubtitle()}
              rightElement={<Text style={styles.arrow}>›</Text>}
              onPress={handleRemindTimePress}
              isLast
            />
          </View>
        </View>

        {/* 分组3: 数据与工具 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>数据与工具</Text>
        </View>

        {/* 退出登录 */}
        <View style={styles.section}>
          <View style={styles.card}>
            <SettingsRow
              icon="🚪"
              title="退出登录"
              rightElement={<View />}
              onPress={handleLogout}
              titleColor="#E53935"
              isLast
            />
          </View>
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
  scrollView: {
    flex: 1,
  },

  // 用户信息区
  userSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 26,
    color: '#FFFFFF',
  },
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarBadgeIcon: {
    fontSize: 8,
  },
  userDetails: {
    flex: 1,
    marginLeft: 14,
  },
  nickname: {
    fontSize: 17,
    fontWeight: '600',
    color: '#2C2420',
  },
  contact: {
    fontSize: 12,
    color: '#8A7A6A',
    marginTop: 3,
  },
  diaryCountBadge: {
    backgroundColor: '#FDF3E3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  diaryCountText: {
    fontSize: 11,
    color: '#C4872A',
    fontWeight: '500',
  },
  editButton: {
    padding: 6,
  },
  editButtonText: {
    fontSize: 12,
    color: '#C4872A',
  },
  separator: {
    height: 6,
    backgroundColor: '#F5F0E8',
    marginTop: 16,
    marginHorizontal: -20,
  },

  // 快捷功能区
  quickAccessSection: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 10,
  },
  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8DDD0',
  },
  quickIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  quickTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#2C2420',
  },
  quickValue: {
    fontSize: 11,
    color: '#8A7A6A',
    marginTop: 2,
  },

  // 设置分组
  section: {
    marginTop: 12,
  },
  sectionLabel: {
    fontSize: 12,
    color: '#8A7A6A',
    marginBottom: 8,
    marginLeft: 16,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  arrow: {
    fontSize: 18,
    color: '#C0B0A0',
  },
  bottomPadding: {
    height: 32,
  },
});
