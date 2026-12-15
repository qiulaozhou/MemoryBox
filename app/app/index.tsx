import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '@/store/auth.store';
import { Colors, Gradients } from '@/constants/colors';

export default function SplashScreen() {
  const router = useRouter();
  const { isAuthenticated, isPinLocked } = useAuthStore();

  const handleStart = () => {
    if (isAuthenticated) {
      if (isPinLocked) {
        // 已登录但需要验证PIN
        router.replace('/pin-lock');
      } else {
        // 已登录且无需PIN，直接进入主页
        router.replace('/(tabs)');
      }
    } else {
      // 未登录，进入登录页
      router.push('/auth/login');
    }
  };

  return (
    <LinearGradient
      colors={[Gradients.splash[0], Gradients.splash[1], Gradients.splash[2]]}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar style="light" />
      
      {/* 背景光晕效果 */}
      <View style={styles.glowContainer}>
        <View style={styles.glow} />
      </View>

      {/* Logo 图标 */}
      <Text style={styles.icon}>📦</Text>

      {/* 主标题 */}
      <Text style={styles.logo}>记忆盒子</Text>
      
      {/* 英文副标题 */}
      <Text style={styles.logoEn}>MEMORY BOX</Text>

      {/* 标语 */}
      <Text style={styles.tagline}>留住每一刻，回味每一年</Text>

      {/* 开始按钮 */}
      <Pressable 
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed
        ]}
        onPress={handleStart}
      >
        <Text style={styles.buttonText}>开始记录 →</Text>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowContainer: {
    position: 'absolute',
    top: '30%',
    left: '50%',
    transform: [{ translateX: -150 }, { translateY: -150 }],
  },
  glow: {
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(196,135,42,0.15)',
  },
  icon: {
    fontSize: 52,
    marginBottom: 16,
  },
  logo: {
    fontFamily: 'System',
    fontSize: 32,
    color: Colors.amberLight,
    fontStyle: 'italic',
    letterSpacing: 2,
    textAlign: 'center',
  },
  logoEn: {
    fontFamily: 'System',
    fontSize: 12,
    color: Colors.darkText,
    letterSpacing: 4,
    marginTop: 4,
    textAlign: 'center',
  },
  tagline: {
    color: Colors.darkTextMuted,
    fontSize: 11,
    marginTop: 20,
    letterSpacing: 2,
  },
  button: {
    marginTop: 48,
    paddingVertical: 12,
    paddingHorizontal: 40,
    backgroundColor: Colors.amber,
    borderRadius: 30,
    shadowColor: Colors.amber,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: 'white',
    fontSize: 13,
    fontFamily: 'System',
    letterSpacing: 1,
    fontWeight: '500',
  },
});
