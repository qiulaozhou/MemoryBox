import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Space,
  Spin,
  Switch,
  Typography,
} from 'antd'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

const DEFAULT_SETTINGS = {
  id: 1,
  createdAt: null,
  updatedAt: null,
  aiBaseUrl: '',
  aiModel: '',
  uploadPath: '',
  uploadMaxFileSizeMb: 10,
  allowRegister: true,
}

function formatDateTime(value) {
  if (!value) {
    return '--'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '--'
  }
  return date.toLocaleString('zh-CN', { hour12: false })
}
function AdminSystemSettingsPage() {
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [currentSettings, setCurrentSettings] = useState(DEFAULT_SETTINGS)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminService.getSystemSettings()
      const normalized = {
        ...DEFAULT_SETTINGS,
        ...(data || {}),
      }
      form.setFieldsValue(normalized)
      setCurrentSettings(normalized)
      setLoaded(true)
      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载系统设置失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [form, message])

  useEffect(() => {
    load()
  }, [load])

  const save = async () => {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    setSaving(true)
    try {
      const payload = {
        aiBaseUrl: values.aiBaseUrl?.trim() || undefined,
        aiModel: values.aiModel?.trim() || undefined,
        uploadPath: values.uploadPath?.trim() || undefined,
        uploadMaxFileSizeMb: values.uploadMaxFileSizeMb,
        allowRegister: Boolean(values.allowRegister),
      }
      const data = await adminService.updateSystemSettings(payload)
      const normalized = {
        ...DEFAULT_SETTINGS,
        ...(data || {}),
      }
      form.setFieldsValue(normalized)
      setCurrentSettings(normalized)
      message.success('设置已保存：上传限制与注册开关即时生效')
    } catch (error) {
      message.error(getErrorMessage(error, '保存系统设置失败'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !loaded) {
    return (
      <Card className="mb-card">
        <div className="mb-center">
          <Spin />
        </div>
      </Card>
    )
  }

  if (!loaded) {
    return (
      <Card className="mb-card">
        <Empty description={loadError || '暂无系统设置'}>
          <Button onClick={load}>重试</Button>
        </Empty>
      </Card>
    )
  }

  return (
    <div className="mb-admin-page">
      <Card
        className="mb-card mb-card-flex"
        extra={
          <Space>
            <Button onClick={load}>刷新</Button>
            <Button type="primary" loading={saving} onClick={save}>
              保存设置
            </Button>
          </Space>
        }
      >
        <Typography.Text type="secondary">
          最近更新：{formatDateTime(currentSettings?.updatedAt)}
        </Typography.Text>

        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Card size="small" title="AI 接口配置">
              <Form.Item label="API Base URL" name="aiBaseUrl">
                <Input placeholder="例如: https://open.bigmodel.cn/api/paas/v4" />
              </Form.Item>
              <Form.Item label="模型" name="aiModel" style={{ marginBottom: 0 }}>
                <Input placeholder="例如: glm-4-flash" />
              </Form.Item>
            </Card>

            <Card size="small" title="存储配置">
              <Form.Item label="上传路径" name="uploadPath">
                <Input placeholder="例如: ./uploads/images" />
              </Form.Item>
              <Form.Item
                label="单文件大小限制（MB）"
                name="uploadMaxFileSizeMb"
                style={{ marginBottom: 0 }}
                rules={[
                  { required: true, message: '请输入文件大小限制' },
                  { type: 'number', min: 1, max: 200, message: '请输入 1-200 之间的数字' },
                ]}
              >
                <InputNumber min={1} max={200} style={{ width: '100%' }} />
              </Form.Item>
            </Card>

            <Card size="small" title="安全配置">
              <Form.Item
                label="允许新用户注册"
                name="allowRegister"
                valuePropName="checked"
                style={{ marginBottom: 0 }}
              >
                <Switch />
              </Form.Item>
            </Card>
          </Space>
        </Form>
      </Card>
    </div>
  )
}

export default AdminSystemSettingsPage
