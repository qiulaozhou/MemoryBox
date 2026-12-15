import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Avatar,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Upload,
} from 'antd'
import { CameraOutlined, LeftOutlined, LockOutlined, SaveOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { setNickname } from '../../lib/auth-storage'
import { getErrorMessage } from '../../lib/error'
import { authService } from '../../services/auth'
import { uploadService } from '../../services/upload'
import { userService } from '../../services/user'

const GENDER_OPTIONS = [
  { label: '保密', value: 'secret' },
  { label: '男', value: 'male' },
  { label: '女', value: 'female' },
]

function toBirthdayValue(value) {
  if (!value) {
    return null
  }
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed : null
}

function normalizeProfileSnapshot(values, avatarUrl) {
  const birthday = dayjs.isDayjs(values?.birthday)
    ? values.birthday.format('YYYY-MM-DD')
    : values?.birthday || ''

  return {
    nickname: (values?.nickname || '').trim(),
    bio: (values?.bio || '').trim(),
    gender: values?.gender || 'secret',
    birthday,
    email: (values?.email || '').trim(),
    phone: (values?.phone || '').trim(),
    avatarUrl: avatarUrl || '',
  }
}

function ProfileEditPage({ onNavigate, onProfileUpdated }) {
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [passwordForm] = Form.useForm()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [profile, setProfile] = useState(null)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [initialSnapshot, setInitialSnapshot] = useState('')
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)

  const watchedValues = Form.useWatch([], form)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    try {
      const data = await userService.getProfile()
      setProfile(data || null)
      setAvatarUrl(data?.avatarUrl || '')

      const nextValues = {
        nickname: data?.nickname || '',
        bio: data?.bio || '',
        gender: data?.gender || 'secret',
        birthday: toBirthdayValue(data?.birthday),
        email: data?.email || '',
        phone: data?.phone || '',
      }
      form.setFieldsValue(nextValues)
      setInitialSnapshot(JSON.stringify(normalizeProfileSnapshot(nextValues, data?.avatarUrl || '')))
    } catch (error) {
      message.error(getErrorMessage(error, '加载个人资料失败'))
    } finally {
      setLoading(false)
    }
  }, [form, message])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const currentSnapshot = useMemo(() => {
    return JSON.stringify(normalizeProfileSnapshot(watchedValues || {}, avatarUrl))
  }, [avatarUrl, watchedValues])

  const hasChanges = currentSnapshot !== initialSnapshot

  const handleUpload = async ({ file, onSuccess, onError }) => {
    setUploading(true)
    try {
      const data = await uploadService.uploadImage(file)
      setAvatarUrl(data?.url || '')
      onSuccess?.(data)
      message.success('头像上传成功')
    } catch (error) {
      message.error(getErrorMessage(error, '头像上传失败'))
      onError?.(error)
    } finally {
      setUploading(false)
    }
  }

  const saveProfile = async (values) => {
    const payload = {
      nickname: values.nickname?.trim(),
      bio: values.bio?.trim() || '',
      avatarUrl: avatarUrl || undefined,
      gender: values.gender || 'secret',
      birthday: values.birthday ? values.birthday.format('YYYY-MM-DD') : '',
      email: values.email?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
    }

    setSaving(true)
    try {
      await authService.updateProfile(payload)
      setNickname(payload.nickname)
      onProfileUpdated?.()
      message.success('个人资料已更新')
      await loadProfile()
    } catch (error) {
      message.error(getErrorMessage(error, '保存个人资料失败'))
    } finally {
      setSaving(false)
    }
  }

  const openPasswordModal = () => {
    passwordForm.resetFields()
    setPasswordModalOpen(true)
  }

  const submitPasswordChange = async (values) => {
    setChangingPassword(true)
    try {
      await authService.updateProfile({
        oldPassword: values.oldPassword?.trim(),
        newPassword: values.newPassword?.trim(),
      })
      message.success('密码修改成功')
      passwordForm.resetFields()
      setPasswordModalOpen(false)
    } catch (error) {
      message.error(getErrorMessage(error, '修改密码失败'))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="mb-page">
      <Card
        className="mb-card"
        title="编辑资料"
        extra={
          <Button icon={<LeftOutlined />} onClick={() => onNavigate('/settings')}>
            返回设置
          </Button>
        }
        loading={loading}
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={saveProfile}>
          <div className="mb-profile-edit-head">
            <Avatar size={86} src={avatarUrl || undefined}>
              {profile?.nickname?.charAt(0) || '👤'}
            </Avatar>
            <Space>
              <Upload
                showUploadList={false}
                accept="image/*"
                customRequest={handleUpload}
                disabled={uploading}
              >
                <Button icon={<CameraOutlined />} loading={uploading}>
                  更换头像
                </Button>
              </Upload>
              <Button icon={<LockOutlined />} onClick={openPasswordModal}>
                修改密码
              </Button>
            </Space>
          </div>

          <Form.Item
            label="昵称"
            name="nickname"
            rules={[
              { required: true, message: '请输入昵称' },
              { min: 2, message: '昵称至少 2 个字符' },
              { max: 20, message: '昵称最多 20 个字符' },
            ]}
          >
            <Input maxLength={20} placeholder="请输入昵称" />
          </Form.Item>

          <Form.Item label="个人签名" name="bio">
            <Input.TextArea rows={4} maxLength={100} showCount placeholder="写点什么介绍自己..." />
          </Form.Item>

          <Form.Item label="性别" name="gender">
            <Select options={GENDER_OPTIONS} placeholder="选择性别" />
          </Form.Item>

          <Form.Item label="生日" name="birthday">
            <DatePicker
              style={{ width: '100%' }}
              format="YYYY-MM-DD"
              placeholder="选择生日"
              disabledDate={(current) => current && current.isAfter(dayjs().endOf('day'))}
            />
          </Form.Item>

          <Form.Item
            label="邮箱"
            name="email"
            rules={[{ type: 'email', message: '请输入有效的邮箱地址' }]}
          >
            <Input placeholder="例如：name@example.com" />
          </Form.Item>

          <Form.Item
            label="手机号"
            name="phone"
            rules={[
              {
                validator: (_, value) => {
                  const text = (value || '').trim()
                  if (!text) {
                    return Promise.resolve()
                  }
                  return /^1[3-9]\d{9}$/.test(text)
                    ? Promise.resolve()
                    : Promise.reject(new Error('请输入有效的中国手机号'))
                },
              },
            ]}
          >
            <Input placeholder="例如：13800138000" />
          </Form.Item>

          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => onNavigate('/settings')}>取消</Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={saving}
              disabled={!hasChanges}
            >
              保存
            </Button>
          </Space>
        </Form>
      </Card>

      <Modal
        title="修改密码"
        open={passwordModalOpen}
        destroyOnHidden
        onCancel={() => {
          if (!changingPassword) {
            setPasswordModalOpen(false)
          }
        }}
        onOk={() => passwordForm.submit()}
        confirmLoading={changingPassword}
        okText="确认修改"
        cancelText="取消"
      >
        <Form form={passwordForm} layout="vertical" requiredMark={false} onFinish={submitPasswordChange}>
          <Form.Item
            label="当前密码"
            name="oldPassword"
            rules={[{ required: true, message: '请输入当前密码' }]}
          >
            <Input.Password autoComplete="current-password" placeholder="请输入当前密码" />
          </Form.Item>

          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '新密码至少 6 位' },
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="请输入新密码" />
          </Form.Item>

          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || (getFieldValue('newPassword') || '').trim() === value.trim()) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('两次输入的新密码不一致'))
                },
              }),
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="请再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProfileEditPage
