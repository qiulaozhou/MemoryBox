import { useCallback, useEffect, useState } from 'react'
import {
  App,
  Button,
  Card,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { getErrorMessage } from '../../lib/error'
import { tagService } from '../../services/tag'

const COLOR_OPTIONS = [
  '#C4872A',
  '#E53935',
  '#43A047',
  '#1E88E5',
  '#8E24AA',
  '#F4511E',
  '#00897B',
  '#6D4C41',
]

function TagsPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [tags, setTags] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingTag, setEditingTag] = useState(null)
  const [formState, setFormState] = useState({
    name: '',
    icon: '',
    color: COLOR_OPTIONS[0],
  })

  const loadTags = useCallback(async () => {
    setLoading(true)
    try {
      const data = await tagService.list()
      setTags(Array.isArray(data) ? data : [])
    } catch (error) {
      message.error(getErrorMessage(error, '加载标签失败'))
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  const openCreate = () => {
    setEditingTag(null)
    setFormState({
      name: '',
      icon: '',
      color: COLOR_OPTIONS[0],
    })
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditingTag(record)
    setFormState({
      name: record.name || '',
      icon: record.icon || '',
      color: record.color || COLOR_OPTIONS[0],
    })
    setModalOpen(true)
  }

  const saveTag = async () => {
    if (!formState.name.trim()) {
      message.warning('请输入标签名称')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: formState.name.trim(),
        icon: formState.icon.trim() || undefined,
        color: formState.color,
      }

      if (editingTag) {
        const updated = await tagService.update(editingTag.id, payload)
        setTags((prev) => prev.map((item) => (item.id === editingTag.id ? updated : item)))
        message.success('标签已更新')
      } else {
        const created = await tagService.create(payload)
        setTags((prev) => [created, ...prev])
        message.success('标签已创建')
      }
      setModalOpen(false)
    } catch (error) {
      message.error(getErrorMessage(error, '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  const removeTag = async (record) => {
    try {
      await tagService.remove(record.id)
      setTags((prev) => prev.filter((item) => item.id !== record.id))
      message.success('标签已删除')
    } catch (error) {
      message.error(getErrorMessage(error, '删除失败'))
    }
  }

  const columns = [
    {
      title: '标签',
      key: 'tag',
      render: (_, record) => (
        <Space>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: record.color || '#c4872a',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              fontSize: 14,
            }}
          >
            {record.icon || (record.name ? record.name.charAt(0) : '#')}
          </div>
          <Typography.Text strong>{record.name}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '颜色',
      dataIndex: 'color',
      key: 'color',
      width: 90,
      render: (color) => (
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: 4,
            background: color || '#c4872a',
            border: '1px solid #e8ddd0',
          }}
        />
      ),
    },
    {
      title: '日记数',
      dataIndex: 'diaryCount',
      key: 'diaryCount',
      width: 100,
      render: (value) => <Tag color="gold">{value || 0} 篇</Tag>,
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="删除标签"
            description={`该标签下的 ${record.diaryCount || 0} 篇日记将解除关联，确认删除吗？`}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
            onConfirm={() => removeTag(record)}
          >
            <Button size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="mb-page">
      <Card
        className="mb-card mb-card-flex"
        title="标签管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新建标签
          </Button>
        }
      >
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={tags}
          pagination={{ pageSize: 8 }}
        />
      </Card>

      <Modal
        open={modalOpen}
        title={editingTag ? '编辑标签' : '新建标签'}
        onCancel={() => setModalOpen(false)}
        onOk={saveTag}
        okText="保存"
        cancelText="取消"
        confirmLoading={saving}
      >
        <Space orientation="vertical" size={14} style={{ width: '100%' }}>
          <div>
            <Typography.Text>名称</Typography.Text>
            <Input
              value={formState.name}
              maxLength={50}
              placeholder="例如：学习"
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, name: event.target.value }))
              }
              style={{ marginTop: 8 }}
            />
          </div>
          <div>
            <Typography.Text>Emoji 图标</Typography.Text>
            <Input
              value={formState.icon}
              maxLength={2}
              placeholder="例如：📚"
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, icon: event.target.value }))
              }
              style={{ marginTop: 8 }}
            />
          </div>
          <div>
            <Typography.Text>颜色</Typography.Text>
            <div className="mb-color-grid">
              {COLOR_OPTIONS.map((color) => (
                <button
                  type="button"
                  key={color}
                  className={`mb-color-dot ${
                    formState.color === color ? 'is-selected' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setFormState((prev) => ({ ...prev, color }))}
                />
              ))}
            </div>
          </div>
        </Space>
      </Modal>
    </div>
  )
}

export default TagsPage
