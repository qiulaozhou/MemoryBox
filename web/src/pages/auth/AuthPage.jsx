import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Form, Input, Segmented, Typography, message } from 'antd'
import { getErrorMessage } from '../../lib/error'
import { setAuthTokens } from '../../lib/auth-storage'
import { authService } from '../../services/auth'

function isPhoneAccount(value) {
  return /^1\d{10}$/.test(String(value || '').trim())
}

function accountToRegisterPayload(account, verifyCode) {
  const normalized = String(account || '').trim()
  if (normalized.includes('@')) {
    return { email: normalized }
  }
  return {
    phone: normalized,
    verifyCode: String(verifyCode || '').trim() || undefined,
  }
}

function AuthPage({ onSuccess }) {
  const [mode, setMode] = useState('login')
  const [submitting, setSubmitting] = useState(false)
  const [sendingCode, setSendingCode] = useState(false)
  const [codeCooldown, setCodeCooldown] = useState(0)
  const [form] = Form.useForm()

  const isLogin = mode === 'login'
  const title = useMemo(() => (isLogin ? '欢迎回来' : '创建账号'), [isLogin])

  useEffect(() => {
    if (codeCooldown <= 0) {
      return undefined
    }
    const timer = window.setInterval(() => {
      setCodeCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [codeCooldown])

  const sendRegisterCode = async () => {
    const account = form.getFieldValue('account')
    const phone = String(account || '').trim()

    if (!isPhoneAccount(phone)) {
      message.warning('请输入中国大陆手机号后再发送验证码')
      return
    }

    setSendingCode(true)
    try {
      await authService.sendRegisterCode({ phone })
      message.success('验证码已发送，请注意查收')
      setCodeCooldown(60)
    } catch (error) {
      message.error(getErrorMessage(error, '发送验证码失败'))
    } finally {
      setSendingCode(false)
    }
  }

  const submit = async (values) => {
    setSubmitting(true)
    try {
      if (isLogin) {
        const payload = {
          account: values.account,
          password: values.password,
          deviceType: 'web',
          deviceName: typeof navigator !== 'undefined' ? navigator.userAgent : 'browser',
        }
        const data = await authService.login(payload)
        setAuthTokens(
          data.accessToken,
          data.refreshToken,
          data.role || 'USER',
          data.nickname,
        )
      } else {
        if (values.password !== values.confirmPassword) {
          message.error('两次输入的密码不一致')
          return
        }
        const accountPayload = accountToRegisterPayload(values.account, values.verifyCode)
        const data = await authService.register({
          nickname: values.nickname,
          password: values.password,
          ...accountPayload,
        })
        setAuthTokens(
          data.accessToken,
          data.refreshToken,
          data.role || 'USER',
          data.nickname || values.nickname,
        )
      }
      message.success(isLogin ? '登录成功' : '注册成功')
      onSuccess()
    } catch (error) {
      message.error(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mb-auth-wrap">
      <Card className="mb-auth-card" bordered={false}>
        <div className="mb-auth-head">
          <Typography.Title level={3} style={{ margin: 0 }}>
            记忆盒子
          </Typography.Title>
          <Typography.Text type="secondary">{title}</Typography.Text>
        </div>

        <Segmented
          className="mb-auth-segment"
          options={[
            { label: '登录', value: 'login' },
            { label: '注册', value: 'register' },
          ]}
          block
          value={mode}
          onChange={(value) => {
            setMode(value)
            setCodeCooldown(0)
            form.resetFields()
          }}
        />

        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
          {!isLogin ? (
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[{ required: true, message: '请输入昵称' }]}
            >
              <Input placeholder="请输入昵称" />
            </Form.Item>
          ) : null}

          <Form.Item
            label="邮箱 / 手机号"
            name="account"
            rules={[{ required: true, message: '请输入邮箱或手机号' }]}
          >
            <Input placeholder="user@example.com / 13800138000" />
          </Form.Item>

          {!isLogin ? (
            <Form.Item
              label="验证码（手机号注册必填）"
              name="verifyCode"
              dependencies={['account']}
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const account = getFieldValue('account')
                    if (isPhoneAccount(account) && !String(value || '').trim()) {
                      return Promise.reject(new Error('手机号注册需填写验证码'))
                    }
                    return Promise.resolve()
                  },
                }),
              ]}
            >
              <Input
                placeholder="输入6位验证码"
                maxLength={6}
                addonAfter={
                  <Button
                    type="link"
                    size="small"
                    disabled={sendingCode || codeCooldown > 0}
                    onClick={sendRegisterCode}
                    style={{ paddingInline: 0 }}
                  >
                    {codeCooldown > 0 ? `${codeCooldown}s` : '发送验证码'}
                  </Button>
                }
              />
            </Form.Item>
          ) : null}

          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder="请输入密码" />
          </Form.Item>

          {!isLogin ? (
            <Form.Item
              label="确认密码"
              name="confirmPassword"
              rules={[{ required: true, message: '请再次输入密码' }]}
            >
              <Input.Password placeholder="请再次输入密码" />
            </Form.Item>
          ) : null}

          <Button
            htmlType="submit"
            type="primary"
            block
            loading={submitting}
            className="mb-auth-submit"
          >
            {isLogin ? '登 录' : '注 册'}
          </Button>
        </Form>
      </Card>
    </div>
  )
}

export default AuthPage
