import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import { ThemedAlertHost } from '@/components/ui/ThemedAlertHost';
import { setNativeAlert, showThemedAlert } from '@/lib/themed-alert';
import { useAuthStore } from '@/store/auth.store';

// 切到后台超过该时长后回到前台需重新验证 PIN（避免选图、拍照等短暂切出就上锁）
const RELOCK_AFTER_MS = 60 * 1000;

// Register dayjs plugin once
dayjs.extend(isoWeek);

// Keep splash screen until initial setup is done
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isPinLocked = useAuthStore((s) => s.isPinLocked);

  useEffect(() => {
    useAuthStore.getState().restoreSession();

    let backgroundAt = 0;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundAt = Date.now();
      } else if (state === 'active' && backgroundAt) {
        const { isAuthenticated: authed, user, lockWithPin } = useAuthStore.getState();
        if (authed && user?.privacyLock && Date.now() - backgroundAt >= RELOCK_AFTER_MS) {
          lockWithPin();
        }
        backgroundAt = 0;
      }
    });
    return () => sub.remove();
  }, []);

  // 全局路由守卫：上锁时只能停在 PIN 页；未登录（含 token 刷新失败被登出）只能停在启动页/登录页
  useEffect(() => {
    if (!hydrated) return;
    const top = segments[0] as string | undefined;
    const isPublic = !top || top === 'auth';
    if (isAuthenticated && isPinLocked && top && top !== 'pin-lock') {
      router.replace('/pin-lock');
    } else if (!isAuthenticated && !isPublic) {
      router.replace('/auth/login');
    }
  }, [hydrated, isAuthenticated, isPinLocked, segments, router]);

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      SplashScreen.hideAsync();
    }, 100);

    const originalAlert = Alert.alert;
    setNativeAlert(originalAlert);

    Alert.alert = ((title, message, buttons, options) => {
      showThemedAlert(String(title ?? ''), message, buttons, options);
    }) as typeof Alert.alert;

    return () => {
      clearTimeout(splashTimer);
      Alert.alert = originalAlert;
      setNativeAlert(originalAlert);
    };
  }, []);

  return (
    <ThemedAlertHost>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="pin-lock" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ai/summary" options={{ headerShown: false }} />
        <Stack.Screen name="stats/index" options={{ headerShown: false }} />
        <Stack.Screen name="tags/index" options={{ headerShown: false }} />
        <Stack.Screen name="diary/edit/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="diary/trash" options={{ headerShown: false }} />
        <Stack.Screen name="profile/edit" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemedAlertHost>
  );
}
