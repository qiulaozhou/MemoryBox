import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Avatar,
  Button,
  Card,
  Empty,
  Modal,
  Space,
  Spin,
  Switch,
  TimePicker,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { getErrorMessage } from '../../lib/error'
import { authService } from '../../services/auth'
import { exportService } from '../../services/export'
import { userService } from '../../services/user'

const DEFAULT_SETTINGS = {
  notifyOnThisDay: true,
  notifyWriteReminder: false,
  remindTime: '21:00',
  defaultPrivate: true,
  encryptContent: false,
  theme: 'light',
  language: 'zh-CN',
  aiPolishStyle: 'literary',
  aiPolishLevel: 'moderate',
  aiEmotionAuto: true,
  aiTagSuggest: true,
}

function asTimeValue(value) {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return null
  }
  const parsed = dayjs(`2000-01-01 ${value}`)
  return parsed.isValid() ? parsed : null
}

function formatDateTime(value) {
  if (!value) {
    return '未知时间'
  }
  const parsed = dayjs(value)
  if (!parsed.isValid()) {
    return '未知时间'
  }
  return parsed.format('YYYY-MM-DD HH:mm')
}

const LOOPBACK_IP_SET = new Set(['127.0.0.1', '::1', '0:0:0:0:0:0:0:1'])

function normalizeIpAddress(value) {
  if (!value) {
    return ''
  }
  const source = String(value).trim().toLowerCase()
  const first = source.split(',')[0]?.trim() || ''
  if (first.startsWith('::ffff:')) {
    return first.slice(7)
  }
  return first
}

function formatSessionIp(value) {
  const normalized = normalizeIpAddress(value)
  if (normalized === 'localhost' || LOOPBACK_IP_SET.has(normalized)) {
    return '本机登录（127.0.0.1/::1）'
  }
  return value || '未知'
}

function SettingsRow({ title, subtitle, action, isLast = false }) {
  return (
    <div className={`mb-setting-row ${isLast ? 'is-last' : ''}`}>
      <div>
        <div className="mb-setting-title">{title}</div>
        {subtitle ? <div className="mb-setting-subtitle">{subtitle}</div> : null}
      </div>
      {action}
    </div>
  )
}

function SettingsPage({ onLogout, onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [updatingKey, setUpdatingKey] = useState('')
  const [exportingType, setExportingType] = useState('')
  const [sessions, setSessions] = useState([])
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [sessionsError, setSessionsError] = useState('')
  const [revokingSessionId, setRevokingSessionId] = useState(null)
  const [revokingAllSessions, setRevokingAllSessions] = useState(false)

  const loadSessions = useCallback(
    async ({ silent = false } = {}) => {
      setLoadingSessions(true)
      try {
        const sessionList = await authService.listSessions()
        setSessions(Array.isArray(sessionList) ? sessionList : [])
        setSessionsError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载设备列表失败')
        setSessions([])
        setSessionsError(nextError)
        if (!silent) {
          message.error(nextError)
        }
      } finally {
        setLoadingSessions(false)
      }
    },
    [message],
  )

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [profileData, settingsData] = await Promise.all([
        userService.getProfile(),
        userService.getSettings(),
      ])
      setProfile(profileData || null)
      setSettings((prev) => ({ ...prev, ...(settingsData || {}) }))
      setLoadError('')
      await loadSessions({ silent: true })
    } catch (error) {
      const nextError = getErrorMessage(error, '加载设置失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [loadSessions, message])

  useEffect(() => {
    loadData()
  }, [loadData])

  const avatarText = useMemo(() => {
    if (profile?.nickname?.trim()) {
      return profile.nickname.trim().charAt(0).toUpperCase()
    }
    return '👤'
  }, [profile?.nickname])

  const updateSettingsField = async (key, value) => {
    const previous = settings[key]
    setSettings((prev) => ({ ...prev, [key]: value }))
    setUpdatingKey(key)
    try {
      await userService.updateSettings({ [key]: value })
    } catch (error) {
      setSettings((prev) => ({ ...prev, [key]: previous }))
      message.error(getErrorMessage(error, '设置更新失败'))
    } finally {
      setUpdatingKey('')
    }
  }

  const handleExport = async (type) => {
    setExportingType(type)
    try {
      if (type === 'txt') {
        await exportService.downloadTxt()
      } else {
        await exportService.downloadPdf()
      }
      message.success('导出已开始，请查看浏览器下载列表')
    } catch (error) {
      message.error(getErrorMessage(error, '导出失败'))
    } finally {
      setExportingType('')
    }
  }

  const confirmLogout = () => {
    Modal.confirm({
      title: '退出登录',
      content: '确定要退出当前账号吗？',
      okText: '退出',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await authService.logout()
        } catch (error) {
          message.warning(getErrorMessage(error, '退出请求失败，已清除本地登录状态'))
        } finally {
          onLogout?.()
        }
      },
    })
  }

  const handleRevokeSession = async (sessionId) => {
    setRevokingSessionId(sessionId)
    try {
      await authService.revokeSession(sessionId)
      message.success('设备已下线')
      await loadSessions({ silent: true })
    } catch (error) {
      message.error(getErrorMessage(error, '下线设备失败'))
    } finally {
      setRevokingSessionId(null)
    }
  }

  const confirmRevokeSession = (session) => {
    Modal.confirm({
      title: '下线设备',
      content: `确定下线设备「${session?.deviceName || '未知设备'}」吗？`,
      okText: '下线',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => handleRevokeSession(session.id),
    })
  }

  const confirmRevokeAllSessions = () => {
    Modal.confirm({
      title: '下线全部设备',
      content: '此操作将使所有设备需要重新登录，是否继续？',
      okText: '确认下线',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        setRevokingAllSessions(true)
        try {
          await authService.revokeAllSessions()
          message.success('全部设备已下线')
          await loadSessions({ silent: true })
        } catch (error) {
          message.error(getErrorMessage(error, '批量下线失败'))
        } finally {
          setRevokingAllSessions(false)
        }
      },
    })
  }

  if (loading) {
    return (
      <div className="mb-page">
        <Card className="mb-card">
          <div className="mb-center">
            <Spin />
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mb-page">
      <Space orientation="vertical" size={16} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        {loadError ? (
          <Card className="mb-card">
            <Empty description={loadError} image={Empty.PRESENTED_IMAGE_SIMPLE}>
              <Button onClick={loadData}>重试</Button>
            </Empty>
          </Card>
        ) : null}

        <Card className="mb-card" title="⚙️ 设置" extra={<Button onClick={loadData}>刷新</Button>}>
          <div className="mb-profile-line">
            <Avatar size={56} src={profile?.avatarUrl || undefined}>
              {avatarText}
            </Avatar>
            <div style={{ minWidth: 0 }}>
              <div className="mb-profile-name">{profile?.nickname || '未设置昵称'}</div>
              <div className="mb-profile-meta">
                {profile?.email || profile?.phone || '未绑定邮箱或手机号'}
              </div>
              <div className="mb-profile-meta">用户 ID: {profile?.id || '-'}</div>
            </div>
            <Button onClick={() => onNavigate('/profile/edit')}>编辑资料</Button>
          </div>
        </Card>

        <Card className="mb-card" title="我的内容">
          <Space wrap>
            <Button onClick={() => onNavigate('/favorites')}>⭐ 收藏夹</Button>
            <Button onClick={() => onNavigate('/trash')}>🗑️ 回收站</Button>
          </Space>
        </Card>

        <Card className="mb-card" title="隐私与安全">
          <SettingsRow
            title="默认私密日记"
            subtitle="新日记默认仅自己可见"
            action={
              <Switch
                checked={Boolean(settings.defaultPrivate)}
                loading={updatingKey === 'defaultPrivate'}
                onChange={(value) => updateSettingsField('defaultPrivate', value)}
              />
            }
          />
          <SettingsRow
            title="日记内容加密"
            subtitle="保存时加密敏感内容"
            isLast
            action={
              <Switch
                checked={Boolean(settings.encryptContent)}
                loading={updatingKey === 'encryptContent'}
                onChange={(value) => updateSettingsField('encryptContent', value)}
              />
            }
          />
        </Card>

        <Card className="mb-card" title="通知设置">
          <SettingsRow
            title="回忆提醒"
            subtitle="每日推送那年今日"
            action={
              <Switch
                checked={Boolean(settings.notifyOnThisDay)}
                loading={updatingKey === 'notifyOnThisDay'}
                onChange={(value) => updateSettingsField('notifyOnThisDay', value)}
              />
            }
          />
          <SettingsRow
            title="写日记提醒"
            subtitle={settings.remindTime ? `提醒时间 ${settings.remindTime}` : '未设置提醒时间'}
            action={
              <Switch
                checked={Boolean(settings.notifyWriteReminder)}
                loading={updatingKey === 'notifyWriteReminder'}
                onChange={(value) => updateSettingsField('notifyWriteReminder', value)}
              />
            }
          />
          <SettingsRow
            title="提醒时间"
            subtitle="按 24 小时制设置"
            isLast
            action={
              <TimePicker
                size="small"
                format="HH:mm"
                value={asTimeValue(settings.remindTime)}
                onChange={(_, textValue) => {
                  if (textValue) {
                    updateSettingsField('remindTime', textValue)
                  }
                }}
              />
            }
          />
        </Card>

        <Card
          className="mb-card"
          title="登录设备管理"
          extra={
            <Button size="small" loading={loadingSessions} onClick={() => loadSessions()}>
              刷新设备
            </Button>
          }
        >
          {loadingSessions ? (
            <div className="mb-center" style={{ minHeight: 120 }}>
              <Spin />
            </div>
          ) : sessionsError ? (
            <Empty description={sessionsError} image={Empty.PRESENTED_IMAGE_SIMPLE}>
              <Button onClick={() => loadSessions()}>重新加载设备</Button>
            </Empty>
          ) : sessions.length === 0 ? (
            <Empty description="暂无在线设备" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <Space orientation="vertical" size={0} style={{ width: '100%' }}>
              {sessions.map((session, index) => (
                <SettingsRow
                  key={session.id}
                  title={`${session.deviceName || '未知设备'} · ${session.deviceType || 'unknown'}`}
                  subtitle={`IP ${formatSessionIp(session.ipAddress)} · 最近活跃 ${formatDateTime(session.lastUsedAt || session.createdAt)}`}
                  isLast={index === sessions.length - 1}
                  action={
                    <Button
                      danger
                      size="small"
                      loading={revokingSessionId === session.id}
                      onClick={() => confirmRevokeSession(session)}
                    >
                      下线
                    </Button>
                  }
                />
              ))}
            </Space>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <Typography.Text type="secondary">共 {sessions.length} 台在线设备</Typography.Text>
            <Button
              danger
              disabled={!sessions.length || Boolean(sessionsError)}
              loading={revokingAllSessions}
              onClick={confirmRevokeAllSessions}
            >
              下线全部设备
            </Button>
          </div>
        </Card>

        <Card className="mb-card" title="数据管理">
          <Space wrap>
            <Button loading={exportingType === 'txt'} onClick={() => handleExport('txt')}>
              📏 导出为 TXT
            </Button>
            <Button loading={exportingType === 'pdf'} onClick={() => handleExport('pdf')}>
              📃 导出为 PDF
            </Button>
          </Space>
        </Card>

        <Card className="mb-card">
          <Button block danger onClick={confirmLogout}>
            🚪 退出登录
          </Button>
        </Card>

        {!profile ? (
          <Card className="mb-card">
            <Empty description="个人信息加载失败，请刷新重试" />
          </Card>
        ) : null}
      </Space>
    </div>
  )
}

export default SettingsPage
