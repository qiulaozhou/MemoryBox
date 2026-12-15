import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../services/api';

interface FormRowProps {
  label: string;
  children: React.ReactNode;
  isLast?: boolean;
}

const FormRow = ({ label, children, isLast }: FormRowProps) => (
  <View style={[styles.formRow, isLast && styles.formRowLast]}>
    <Text style={styles.formLabel}>{label}</Text>
    <View style={styles.formContent}>{children}</View>
  </View>
);

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // 表单字段
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState<'secret' | 'male' | 'female'>('secret');
  const [birthday, setBirthday] = useState('');

  // 密码修改
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // PIN 码设置/修改
  const [showPinSection, setShowPinSection] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [pinNew, setPinNew] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSaving, setPinSaving] = useState(false);

  const initialValuesRef = useRef<string>('');

  const loadProfile = useCallback(async () => {
    try {
      const [profileRes, pinRes] = await Promise.all([
        api.get('/user/profile'),
        api.get<{ data: { hasPin: boolean; privacyLock: boolean } }>('/auth/pin/status').catch(() => ({ data: { data: { hasPin: false, privacyLock: false } } })),
      ]);
      const userData = profileRes.data.data;

      setNickname(userData.nickname || '');
      setBio(userData.bio || '');
      setGender(userData.gender || 'secret');
      setBirthday(userData.birthday || '');
      setAvatarUrl(userData.avatarUrl ?? null);
      setHasPin(pinRes.data?.data?.hasPin ?? false);

      setUser({
        ...userData,
        privacyLock: pinRes.data?.data?.privacyLock ?? userData.privacyLock ?? false,
      });

      initialValuesRef.current = JSON.stringify({
        nickname: userData.nickname || '',
        bio: userData.bio || '',
        gender: userData.gender || 'secret',
        birthday: userData.birthday || '',
      });
    } catch (error) {
      console.error('加载个人资料失败:', error);
      Alert.alert('错误', '加载失败，请返回重试');
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const hasChanges = () => {
    const current = JSON.stringify({ nickname, bio, gender, birthday });
    return current !== initialValuesRef.current;
  };

  const handleBack = () => {
    if (hasChanges()) {
      Alert.alert('未保存', '有未保存的改动，确定离开吗？', [
        { text: '继续编辑', style: 'cancel' },
        { text: '放弃修改', style: 'destructive', onPress: () => router.back() },
      ]);
    } else {
      router.back();
    }
  };

  const handleSave = async () => {
    if (!nickname.trim()) {
      Alert.alert('提示', '昵称不能为空');
      return;
    }

    try {
      setSaving(true);
      await api.put('/auth/profile', {
        nickname: nickname.trim(),
        bio: bio.trim(),
        gender,
        birthday,
      });

      await loadProfile();

      Alert.alert('', '保存成功', [
        { text: '确定', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('保存失败', error.response?.data?.message || '请重试');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeAvatar = () => {
    Alert.alert('更换头像', '请选择图片来源', [
      { text: '取消', style: 'cancel' },
      { text: '📷 拍照', onPress: handleCamera },
      { text: '🖼️ 从相册选择', onPress: handleGallery },
    ]);
  };

  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('需要权限', '请在系统设置中允许访问相机');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      await uploadAvatar(result.assets[0]);
    }
  };

  const handleGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('需要权限', '请在系统设置中允许访问相册');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      await uploadAvatar(result.assets[0]);
    }
  };

  const uploadAvatar = async (asset: ImagePicker.ImagePickerAsset) => {
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: `avatar_${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);

      const response = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const imageUrl = response.data?.data?.url;
      if (!imageUrl) {
        throw new Error('未返回图片地址');
      }
      setAvatarUrl(imageUrl);

      await api.put('/auth/profile', { avatarUrl: imageUrl });

      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        useAuthStore.getState().setUser({ ...currentUser, avatarUrl: imageUrl });
      }
    } catch (error: any) {
      Alert.alert('上传失败', error.response?.data?.message || '头像上传失败，请重试');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSetPin = async () => {
    setPinError('');
    const trimmed = pinNew.replace(/\D/g, '');
    if (trimmed.length < 4 || trimmed.length > 6) {
      setPinError('PIN 码须为 4～6 位数字');
      return;
    }
    if (trimmed !== pinConfirm.replace(/\D/g, '')) {
      setPinError('两次输入的 PIN 码不一致');
      return;
    }
    try {
      setPinSaving(true);
      await api.put('/auth/profile', { pin: trimmed });
      setHasPin(true);
      setPinNew('');
      setPinConfirm('');
      setShowPinSection(false);
      Alert.alert('', 'PIN 码设置成功');
    } catch (error: any) {
      setPinError(error.response?.data?.message || '设置失败，请重试');
    } finally {
      setPinSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError('');

    if (!oldPassword) {
      setPasswordError('请输入当前密码');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('新密码至少8位');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致');
      return;
    }

    try {
      await api.put('/auth/profile', {
        oldPassword,
        newPassword,
      });

      Alert.alert('', '密码修改成功');
      setShowPasswordSection(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError('');
    } catch (error: any) {
      setPasswordError(error.response?.data?.message || '修改失败，请检查当前密码');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C4872A" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑资料</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={!hasChanges() || saving}
            style={styles.saveButton}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#C4872A" />
            ) : (
              <Text style={[styles.saveButtonText, !hasChanges() && styles.saveButtonTextDisabled]}>
                保存
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* 头像区域 */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              onPress={handleChangeAvatar}
              disabled={avatarUploading}
              activeOpacity={0.8}
              style={styles.avatarTouchable}
            >
              {avatarUploading ? (
                <View style={[styles.avatarCircle, styles.avatarCircleCenter]}>
                  <ActivityIndicator color="white" />
                </View>
              ) : avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatarCircle}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient colors={['#C4872A', '#A06820']} style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>
                    {user?.nickname?.charAt(0) || '👤'}
                  </Text>
                </LinearGradient>
              )}
              <View style={styles.avatarCameraBadge}>
                <Text style={{ fontSize: 12 }}>📷</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleChangeAvatar}
              disabled={avatarUploading}
              style={styles.changeAvatarButton}
            >
              <Text style={styles.changeAvatarText}>更换头像</Text>
            </TouchableOpacity>
          </View>

          {/* 基本信息 */}
          <View style={styles.section}>
            <View style={styles.card}>
              {/* 昵称 */}
              <FormRow label="昵称">
                <TextInput
                  style={styles.input}
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder="请输入昵称"
                  placeholderTextColor="#C0B0A0"
                  maxLength={20}
                />
                <Text style={styles.charCount}>{nickname.length}/20</Text>
              </FormRow>

              {/* 个性签名 */}
              <FormRow label="签名">
                <View style={styles.textAreaWrapper}>
                  <TextInput
                    style={styles.textArea}
                    value={bio}
                    onChangeText={setBio}
                    placeholder="写点什么..."
                    placeholderTextColor="#C0B0A0"
                    multiline
                    textAlignVertical="top"
                    maxLength={100}
                  />
                  <Text style={styles.charCountAbsolute}>{bio.length}/100</Text>
                </View>
              </FormRow>

              {/* 性别 */}
              <FormRow label="性别">
                <View style={styles.genderRow}>
                  {(['secret', 'male', 'female'] as const).map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.genderOption, gender === g && styles.genderOptionSelected]}
                      onPress={() => setGender(g)}
                    >
                      <Text style={[styles.genderText, gender === g && styles.genderTextSelected]}>
                        {g === 'secret' ? '保密' : g === 'male' ? '男' : '女'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </FormRow>

              {/* PIN 码 */}
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPinSection(!showPinSection)}
              >
                <View style={styles.passwordToggleLeft}>
                  <Text style={styles.passwordToggleText}>
                    {hasPin ? '修改 PIN 码' : '设置 PIN 码'}
                  </Text>
                  {hasPin && (
                    <Text style={styles.pinStatusBadge}>已设置</Text>
                  )}
                </View>
                <Text style={styles.arrow}>›</Text>
              </TouchableOpacity>

              {showPinSection && (
                <View style={styles.passwordForm}>
                  <TextInput
                    style={styles.passwordInput}
                    value={pinNew}
                    onChangeText={setPinNew}
                    placeholder="新 PIN 码（4～6 位数字）"
                    placeholderTextColor="#C0B0A0"
                    keyboardType="number-pad"
                    maxLength={6}
                    secureTextEntry
                  />
                  <TextInput
                    style={styles.passwordInput}
                    value={pinConfirm}
                    onChangeText={setPinConfirm}
                    placeholder="确认 PIN 码"
                    placeholderTextColor="#C0B0A0"
                    keyboardType="number-pad"
                    maxLength={6}
                    secureTextEntry
                  />
                  {pinError && <Text style={styles.passwordError}>{pinError}</Text>}
                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={handleSetPin}
                    disabled={pinSaving}
                  >
                    {pinSaving ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Text style={styles.confirmButtonText}>
                        {hasPin ? '确认修改' : '确认设置'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 账号信息（只读） */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>账号信息</Text>
            <View style={[styles.card, styles.cardReadonly]}>
              {/* 邮箱 */}
              {user?.email && (
                <FormRow label="邮箱">
                  <Text style={styles.readonlyText}>{user.email}</Text>
                  <Text style={styles.verifiedBadge}>已验证 ✓</Text>
                </FormRow>
              )}

              {/* 手机号 */}
              {user?.phone && (
                <FormRow label="手机">
                  <Text style={styles.readonlyText}>
                    {user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}
                  </Text>
                </FormRow>
              )}

              {/* 注册时间 */}
              <FormRow label="注册" isLast>
                <Text style={styles.readonlyText}>
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('zh-CN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : '-'}
                </Text>
              </FormRow>
            </View>
          </View>

          {/* 修改密码 */}
          <View style={styles.section}>
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPasswordSection(!showPasswordSection)}
              >
                <View style={styles.passwordToggleLeft}>
                  <Text style={styles.passwordIcon}>🔑</Text>
                  <Text style={styles.passwordToggleText}>修改密码</Text>
                </View>
                <Text style={styles.arrow}>›</Text>
              </TouchableOpacity>

              {showPasswordSection && (
                <View style={styles.passwordForm}>
                  <TextInput
                    style={styles.passwordInput}
                    value={oldPassword}
                    onChangeText={setOldPassword}
                    placeholder="当前密码"
                    placeholderTextColor="#C0B0A0"
                    secureTextEntry
                  />
                  <TextInput
                    style={styles.passwordInput}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="新密码（至少8位）"
                    placeholderTextColor="#C0B0A0"
                    secureTextEntry
                  />
                  <TextInput
                    style={styles.passwordInput}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="确认新密码"
                    placeholderTextColor="#C0B0A0"
                    secureTextEntry
                  />
                  {passwordError && <Text style={styles.passwordError}>{passwordError}</Text>}
                  <TouchableOpacity style={styles.confirmButton} onPress={handleChangePassword}>
                    <Text style={styles.confirmButtonText}>确认修改</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8DDD0',
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 28,
    color: '#C4872A',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#2C2420',
  },
  saveButton: {
    padding: 4,
    minWidth: 40,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#C4872A',
  },
  saveButtonTextDisabled: {
    color: '#C0B0A0',
  },
  scrollView: {
    flex: 1,
  },

  // 头像区域
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0E8',
  },
  avatarTouchable: {
    position: 'relative',
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircleCenter: {
    backgroundColor: '#C4872A',
  },
  avatarText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#E8DDD0',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  changeAvatarButton: {
    marginTop: 10,
  },
  changeAvatarText: {
    fontSize: 13,
    color: '#C4872A',
  },

  // 表单区域
  section: {
    marginTop: 16,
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
  cardReadonly: {
    backgroundColor: '#FAFAFA',
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0E8',
  },
  formRowLast: {
    borderBottomWidth: 0,
  },
  formLabel: {
    fontSize: 14,
    color: '#8A7A6A',
    width: 72,
  },
  formContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#2C2420',
    textAlign: 'right',
    paddingVertical: 0,
  },
  charCount: {
    fontSize: 10,
    color: '#C0B0A0',
    marginLeft: 8,
  },
  textAreaWrapper: {
    flex: 1,
    position: 'relative',
  },
  textArea: {
    fontSize: 14,
    color: '#2C2420',
    minHeight: 60,
    paddingVertical: 0,
    textAlignVertical: 'top',
  },
  charCountAbsolute: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    fontSize: 10,
    color: '#C0B0A0',
  },

  // 性别选择
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderOption: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F5F0E8',
  },
  genderOptionSelected: {
    backgroundColor: '#C4872A',
  },
  genderText: {
    fontSize: 12,
    color: '#8A7A6A',
  },
  genderTextSelected: {
    color: '#FFFFFF',
  },
  arrow: {
    fontSize: 18,
    color: '#C0B0A0',
    marginLeft: 8,
  },

  // 只读信息
  readonlyText: {
    fontSize: 14,
    color: '#8A7A6A',
    marginRight: 8,
  },
  verifiedBadge: {
    fontSize: 11,
    color: '#43A047',
  },

  // 修改密码
  passwordToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  passwordToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passwordIcon: {
    fontSize: 18,
  },
  passwordToggleText: {
    fontSize: 14,
    color: '#2C2420',
  },
  pinStatusBadge: {
    fontSize: 11,
    color: '#43A047',
    marginLeft: 6,
  },
  passwordForm: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  passwordInput: {
    backgroundColor: '#F5F0E8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E8DDD0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2C2420',
  },
  passwordError: {
    fontSize: 12,
    color: '#E53935',
    marginTop: -4,
  },
  confirmButton: {
    backgroundColor: '#C4872A',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomPadding: {
    height: 40,
  },
});
