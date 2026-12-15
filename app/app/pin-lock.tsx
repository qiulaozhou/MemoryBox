import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import * as LocalAuthentication from 'expo-local-authentication';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { Colors, Gradients } from '@/constants/colors';

const PIN_LENGTH = 4;

export default function PinLockScreen() {
  const router = useRouter();
  const { unlockPin } = useAuthStore();
  
  const [pin, setPin] = useState<string[]>([]);
  const [hasBiometrics, setHasBiometrics] = useState(false);

  useEffect(() => {
    checkBiometrics();
  }, []);

  const checkBiometrics = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setHasBiometrics(compatible && enrolled);
    } catch (error) {
      console.error('Biometrics check failed:', error);
    }
  };

  const handleNumberPress = (num: string) => {
    if (pin.length < PIN_LENGTH) {
      const newPin = [...pin, num];
      setPin(newPin);

      // PIN 输入完成，自动验证
      if (newPin.length === PIN_LENGTH) {
        verifyPin(newPin.join(''));
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  const verifyPin = async (pinCode: string) => {
    try {
      const response = await authService.verifyPin({ pin: pinCode });
      
      if (response.verified) {
        // PIN 验证成功
        unlockPin();
        router.replace('/(tabs)');
      } else {
        // PIN 错误
        Alert.alert('错误', response.message || 'PIN码错误');
        setPin([]);
      }
    } catch (error: any) {
      console.error('PIN verify error:', error);
      Alert.alert('错误', error.response?.data?.message || 'PIN码验证失败');
      setPin([]);
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: '使用生物识别解锁记忆盒子',
        fallbackLabel: '使用PIN码',
        cancelLabel: '取消',
      });

      if (result.success) {
        // 生物识别成功
        unlockPin();
        router.replace('/(tabs)');
      } else {
        Alert.alert('提示', '生物识别失败，请使用PIN码');
      }
    } catch (error) {
      console.error('Biometric auth error:', error);
    }
  };

  const renderKeypad = () => {
    const keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['bio', '0', 'del'],
    ];

    return (
      <View style={styles.keypad}>
        {keys.map((row) => (
          <View key={row.join('-')} style={styles.keypadRow}>
            {row.map((key) => {
              if (key === 'bio') {
                return (
                  <Pressable
                    key={key}
                    style={({ pressed }) => [
                      styles.key,
                      pressed && styles.keyPressed,
                    ]}
                    onPress={handleBiometricAuth}
                    disabled={!hasBiometrics}
                  >
                    <Text style={[styles.keyText, styles.keyTextSmall]}>
                      {hasBiometrics ? '生物' : ''}
                    </Text>
                  </Pressable>
                );
              }

              if (key === 'del') {
                return (
                  <Pressable
                    key={key}
                    style={({ pressed }) => [
                      styles.key,
                      pressed && styles.keyPressed,
                    ]}
                    onPress={handleDelete}
                  >
                    <Text style={styles.keyText}>⌫</Text>
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={key}
                  style={({ pressed }) => [
                    styles.key,
                    pressed && styles.keyPressed,
                  ]}
                  onPress={() => handleNumberPress(key)}
                >
                  <Text style={styles.keyText}>{key}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <LinearGradient
      colors={[Gradients.lock[0], Gradients.lock[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar style="light" />

      {/* 锁图标 */}
      <Text style={styles.lockIcon}>🔐</Text>

      {/* 标题 */}
      <Text style={styles.title}>解锁记忆盒子</Text>

      {/* 副标题 */}
      <Text style={styles.subtitle}>
        输入密码以继续{'\n'}保护您的隐私
      </Text>

      {/* PIN 点显示 */}
      <View style={styles.pinDots}>
        {Array.from({ length: PIN_LENGTH }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.pinDot,
              pin.length > index && styles.pinDotFilled,
            ]}
          />
        ))}
      </View>

      {/* 数字键盘 */}
      {renderKeypad()}

      {/* 生物识别提示 */}
      {hasBiometrics && (
        <Pressable style={styles.bioButton} onPress={handleBiometricAuth}>
          <Text style={styles.bioButtonText}>
            👆 {Platform.OS === 'ios' ? 'Face ID / Touch ID' : '指纹'} 解锁
          </Text>
        </Pressable>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lockIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'System',
    fontSize: 20,
    color: Colors.amberLight,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.darkTextMuted,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 18,
  },
  pinDots: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#4A4238',
  },
  pinDotFilled: {
    backgroundColor: Colors.amber,
    borderColor: Colors.amber,
  },
  keypad: {
    width: 200,
    gap: 12,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
  },
  key: {
    width: 58,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: 'rgba(196,135,42,0.2)',
  },
  keyText: {
    fontSize: 20,
    color: Colors.cream,
  },
  keyTextSmall: {
    fontSize: 14,
    color: Colors.darkTextMuted,
  },
  bioButton: {
    marginTop: 16,
  },
  bioButtonText: {
    fontSize: 12,
    color: Colors.amber,
  },
});
