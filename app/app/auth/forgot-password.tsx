import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { authService } from '@/services/auth.service';
import { Colors } from '@/constants/colors';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [account, setAccount] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

  const sendCode = async () => {
    const normalized = account.trim();
    if (!normalized) {
      Alert.alert('提示', '请先输入邮箱或手机号');
      return;
    }

    setSendingCode(true);
    try {
      await authService.forgotPassword(normalized);
      setCodeCooldown(60);
      Alert.alert('提示', '验证码已发送，请查收短信');
    } catch (error: any) {
      console.error('Forgot password error:', error);
      Alert.alert('提示', error.response?.data?.message || '发送失败，请稍后重试');
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async () => {
    const normalized = account.trim();
    if (!normalized || !verifyCode.trim() || !newPassword || !confirmPassword) {
      Alert.alert('提示', '请填写完整信息');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('提示', '两次输入的新密码不一致');
      return;
    }

    setLoading(true);

    try {
      await authService.resetPassword({
        account: normalized,
        verifyCode: verifyCode.trim(),
        newPassword,
      });
      Alert.alert('成功', '密码重置成功，请使用新密码登录', [
        { text: '确定', onPress: () => router.replace('/auth/login') },
      ]);
    } catch (error: any) {
      console.error('Reset password error:', error);
      Alert.alert('提示', error.response?.data?.message || '重置失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>‹ 返回</Text>
      </Pressable>

      <Text style={styles.title}>重置密码</Text>
      <Text style={styles.subtitle}>输入账号并获取验证码，完成密码重置</Text>

      <View style={styles.formCard}>
        <View style={styles.form}>
          <Text style={styles.label}>邮箱 / 手机号</Text>
          <TextInput
            style={styles.input}
            placeholder="user@example.com / 13800138000"
            placeholderTextColor={Colors.inkMuted}
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>验证码</Text>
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
              style={({ pressed }) => [
                styles.codeButton,
                pressed && styles.codeButtonPressed,
                (sendingCode || codeCooldown > 0) && styles.codeButtonDisabled,
              ]}
              onPress={sendCode}
              disabled={sendingCode || codeCooldown > 0}
            >
              <Text style={styles.codeButtonText}>
                {codeCooldown > 0 ? `${codeCooldown}s` : sendingCode ? '发送中...' : '发送验证码'}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>新密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入新密码"
            placeholderTextColor={Colors.inkMuted}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
          />

          <Text style={styles.label}>确认新密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请再次输入新密码"
            placeholderTextColor={Colors.inkMuted}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? '提交中...' : '确认重置'}</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.hint}>说明：当前通过短信验证码完成重置。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.warmWhite,
    padding: 20,
    paddingTop: 54,
  },
  backButton: {
    marginBottom: 14,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    fontSize: 14,
    color: Colors.amber,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.inkMuted,
    lineHeight: 18,
    marginBottom: 14,
  },
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: '#E8DDD0',
    borderRadius: 14,
    padding: 14,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
  form: {
    marginTop: 2,
  },
  label: {
    fontSize: 10,
    color: Colors.inkMuted,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  input: {
    width: '100%',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.ink,
    marginBottom: 10,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginBottom: 10,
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
  button: {
    width: '100%',
    backgroundColor: Colors.amber,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: Colors.amber,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '500',
  },
  hint: {
    fontSize: 10,
    color: Colors.inkMuted,
    textAlign: 'center',
    marginTop: 18,
    fontStyle: 'italic',
    lineHeight: 16,
  },
});
