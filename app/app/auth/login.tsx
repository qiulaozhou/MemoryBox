import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { Colors } from '@/constants/colors';

function isPhoneAccount(value: string) {
  return /^1\d{10}$/.test(String(value || '').trim());
}

export default function LoginScreen() {
  const router = useRouter();
  const { login: setAuth, setUser } = useAuthStore();

  const [isLogin, setIsLogin] = useState(true);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [codeCooldown, setCodeCooldown] = useState(0);

  useEffect(() => {
    if (codeCooldown <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      setCodeCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [codeCooldown]);

  const sendRegisterCode = async () => {
    const phone = account.trim();
    if (!isPhoneAccount(phone)) {
      Alert.alert('提示', '请输入中国大陆手机号后再发送验证码');
      return;
    }

    setSendingCode(true);
    try {
      await authService.sendRegisterCode(phone);
      setCodeCooldown(60);
      Alert.alert('提示', '验证码已发送，请注意查收短信');
    } catch (error: any) {
      Alert.alert('错误', error.response?.data?.message || '发送验证码失败');
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async () => {
    const normalizedAccount = account.trim();

    if (!normalizedAccount || !password) {
      Alert.alert('提示', '请填写完整信息');
      return;
    }

    if (!isLogin && !nickname.trim()) {
      Alert.alert('提示', '请输入昵称');
      return;
    }

    const isPhone = isPhoneAccount(normalizedAccount);
    if (!isLogin && isPhone && !verifyCode.trim()) {
      Alert.alert('提示', '手机号注册需要填写验证码');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const response = await authService.login({
          account: normalizedAccount,
          password,
        });

        const user = {
          id: response.userId,
          email: '',
          phone: '',
          nickname: response.nickname,
          avatarUrl: response.avatarUrl ?? null,
          bio: null,
          privacyLock: false,
          createdAt: new Date().toISOString(),
        };

        setAuth(response.accessToken, response.refreshToken, user);
        // 刚用密码登录无需再验 PIN，但要持久化真实的隐私锁状态，重启或回到前台时才会上锁
        authService
          .getPinStatus()
          .then((status) => setUser({ ...user, privacyLock: Boolean(status?.privacyLock && status?.hasPin) }))
          .catch(() => {});
        router.replace('/(tabs)');
      } else {
        const isEmail = normalizedAccount.includes('@');
        const response = await authService.register({
          [isEmail ? 'email' : 'phone']: normalizedAccount,
          verifyCode: isEmail ? undefined : verifyCode.trim(),
          password,
          nickname: nickname.trim() || '记录者',
        });

        const user = {
          id: response.userId,
          email: '',
          phone: '',
          nickname: response.nickname,
          avatarUrl: response.avatarUrl ?? null,
          bio: null,
          privacyLock: false,
          createdAt: new Date().toISOString(),
        };

        setAuth(response.accessToken, response.refreshToken, user);
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      Alert.alert('错误', error.response?.data?.message || (isLogin ? '登录失败' : '注册失败'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoSection}>
          <Text style={styles.icon}>📦</Text>
          <Text style={styles.title}>记忆盒子</Text>
          <Text style={styles.subtitle}>记录生活，珍藏时光</Text>
        </View>

        <View style={styles.tabSwitch}>
          <Pressable
            style={[styles.tab, isLogin && styles.tabActive]}
            onPress={() => {
              setIsLogin(true);
              setVerifyCode('');
              setCodeCooldown(0);
            }}
          >
            <Text style={[styles.tabText, isLogin && styles.tabTextActive]}>登录</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, !isLogin && styles.tabActive]}
            onPress={() => {
              setIsLogin(false);
              setVerifyCode('');
              setCodeCooldown(0);
            }}
          >
            <Text style={[styles.tabText, !isLogin && styles.tabTextActive]}>注册</Text>
          </Pressable>
        </View>

        <View style={styles.form}>
          {!isLogin && (
            <>
              <Text style={styles.label}>昵称</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入昵称"
                placeholderTextColor={Colors.inkMuted}
                value={nickname}
                onChangeText={setNickname}
                autoCapitalize="none"
              />
            </>
          )}

          <Text style={styles.label}>邮箱 / 手机号</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入邮箱或手机号"
            placeholderTextColor={Colors.inkMuted}
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          {!isLogin && (
            <>
              <Text style={styles.label}>验证码（手机号注册必填）</Text>
              <View style={styles.codeRow}>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="输入6位验证码"
                  placeholderTextColor={Colors.inkMuted}
                  value={verifyCode}
                  onChangeText={setVerifyCode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <Pressable
                  onPress={sendRegisterCode}
                  disabled={sendingCode || codeCooldown > 0}
                  style={({ pressed }) => [
                    styles.codeButton,
                    pressed && styles.codeButtonPressed,
                    (sendingCode || codeCooldown > 0) && styles.codeButtonDisabled,
                  ]}
                >
                  <Text style={styles.codeButtonText}>
                    {codeCooldown > 0 ? `${codeCooldown}s` : sendingCode ? '发送中...' : '发送验证码'}
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          <Text style={styles.label}>密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入密码"
            placeholderTextColor={Colors.inkMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {isLogin && (
            <Pressable onPress={() => router.push('/auth/forgot-password')}>
              <Text style={styles.forgot}>忘记密码？</Text>
            </Pressable>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.submitButtonPressed,
              loading && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? '处理中...' : isLogin ? '登 录' : '注 册'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.warmWhite,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 160,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  icon: {
    fontSize: 36,
  },
  title: {
    fontFamily: 'System',
    fontSize: 22,
    color: Colors.ink,
    fontStyle: 'italic',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.inkMuted,
    marginTop: 2,
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: Colors.parchment,
    borderRadius: 8,
    padding: 3,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: 'white',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 12,
    color: Colors.inkMuted,
  },
  tabTextActive: {
    color: Colors.amber,
    fontWeight: '500',
  },
  form: {
    marginTop: 8,
  },
  label: {
    fontSize: 10,
    color: Colors.inkMuted,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  input: {
    width: '100%',
    backgroundColor: Colors.parchment,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 12,
    color: Colors.ink,
    marginBottom: 8,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  codeInput: {
    flex: 1,
    marginBottom: 0,
  },
  codeButton: {
    minWidth: 96,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.amber,
    backgroundColor: '#FFF7EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeButtonPressed: {
    opacity: 0.8,
  },
  codeButtonDisabled: {
    opacity: 0.6,
  },
  codeButtonText: {
    fontSize: 11,
    color: Colors.amber,
    fontWeight: '500',
  },
  forgot: {
    fontSize: 10,
    color: Colors.amber,
    textAlign: 'right',
    marginTop: -4,
    marginBottom: 12,
  },
  submitButton: {
    width: '100%',
    backgroundColor: Colors.amber,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: Colors.amber,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  submitButtonPressed: {
    opacity: 0.8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 2,
  },
});
