import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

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

function AdminTagsPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [tags, setTags] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)

  const [keyword, setKeyword] = useState('')
  const [userId, setUserId] = useState('')
  const [isPreset, setIsPreset] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingTag, setEditingTag] = useState(null)
  const [formState, setFormState] = useState({
    userId: '',
    name: '',
    icon: '',
    color: COLOR_OPTIONS[0],
    isPreset: false,
  })

  const loadTags = useCallback(
    async ({
      nextPage = 1,
      nextSize = size,
      nextKeyword = keyword,
      nextUserId = userId,
      nextIsPreset = isPreset,
    } = {}) => {
      setLoading(true)
      try {
        const data = await adminService.getTags({
          page: nextPage,
          size: nextSize,
          keyword: nextKeyword?.trim() || undefined,
          userId: nextUserId ? Number(nextUserId) : undefined,
          isPreset:
            nextIsPreset === '' || nextIsPreset === null ? undefined : Boolean(nextIsPreset),
        })
        setTags(Array.isArray(data?.records) ? data.records : [])
        setPage(data?.current || nextPage)
        setSize(data?.size || nextSize)
        setTotal(data?.total || 0)
        setLoadError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载标签失败')
        setLoadError(nextError)
        message.error(nextError)
      } finally {
        setLoading(false)
      }
    },
    [isPreset, keyword, message, size, userId],
  )

  useEffect(() => {
    loadTags()
  }, [loadTags])

  const totalDiaryCount = useMemo(
    () => tags.reduce((acc, item) => acc + Number(item?.diaryCount || 0), 0),
    [tags],
  )

  const openCreate = () => {
    setEditingTag(null)
    setFormState({
      userId: '',
      name: '',
      icon: '',
      color: COLOR_OPTIONS[0],
      isPreset: false,
    })
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditingTag(record)
    setFormState({
      userId: record?.userId || '',
      name: record?.name || '',
      icon: record?.icon || '',
      color: record?.color || COLOR_OPTIONS[0],
      isPreset: Boolean(record?.isPreset),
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
      if (editingTag) {
        const payload = {
          name: formState.name.trim(),
          icon: formState.icon.trim() || undefined,
          color: formState.color,
          isPreset: formState.isPreset,
        }
        await adminService.updateTag(editingTag.id, payload)
        message.success('标签已更新')
      } else {
        const payload = {
          userId: formState.userId ? Number(formState.userId) : undefined,
          name: formState.name.trim(),
          icon: formState.icon.trim() || undefined,
          color: formState.color,
          isPreset: formState.isPreset,
        }
        await adminService.createTag(payload)
        message.success('标签已创建')
      }

      setModalOpen(false)
      await loadTags({ nextPage: page, nextSize: size })
    } catch (error) {
      message.error(getErrorMessage(error, '保存标签失败'))
    } finally {
      setSaving(false)
    }
  }

  const removeTag = async (record) => {
    try {
      await adminService.deleteTag(record.id)
      message.success('标签已删除')
      await loadTags({ nextPage: page, nextSize: size })
    } catch (error) {
      message.error(getErrorMessage(error, '删除标签失败'))
    }
  }

  return (
    <div className="mb-admin-page">
      <Space orientation="vertical" size={12} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        <Card className="mb-card">
          <Space size={24} wrap>
            <Statistic title="当前页标签数" value={tags.length} />
            <Statistic title="标签总数" value={total} />
            <Statistic title="当前页关联日记总数" value={totalDiaryCount} />
          </Space>
        </Card>

        <Card
          className="mb-card mb-card-flex"
          title="标签管理"
          extra={
            <Space wrap>
              <Input.Search
                allowClear
                placeholder="搜索标签名称/图标/用户昵称"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onSearch={() => loadTags({ nextPage: 1 })}
                style={{ width: 260 }}
              />
              <Input
                placeholder="用户ID"
                value={userId}
                onChange={(event) => setUserId(event.target.value.replace(/\D/g, ''))}
                style={{ width: 110 }}
              />
              <Select
                value={isPreset}
                onChange={setIsPreset}
                style={{ width: 130 }}
                options={[
                  { label: '全部来源', value: '' },
                  { label: '预设', value: true },
                  { label: '自定义', value: false },
                ]}
              />
              <Button type="primary" onClick={() => loadTags({ nextPage: 1 })}>
                查询
              </Button>
              <Button onClick={() => loadTags({ nextPage: page, nextSize: size })}>刷新</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                新建标签
              </Button>
            </Space>
          }
        >
          {loading && tags.length === 0 ? (
            <div className="mb-center">
              <Spin />
            </div>
          ) : loadError && tags.length === 0 ? (
            <Empty description={loadError}>
              <Button onClick={() => loadTags({ nextPage: 1 })}>重试</Button>
            </Empty>
          ) : (
            <Table
              rowKey="id"
              dataSource={tags}
              pagination={{
                current: page,
                pageSize: size,
                total,
                showSizeChanger: true,
                pageSizeOptions: [10, 20, 50],
                onChange: (nextPage, nextSize) =>
                  loadTags({ nextPage, nextSize }),
              }}
              columns={[
                {
                  title: '标签',
                  key: 'tag',
                  render: (_, record) => (
                    <Space>
                      <div
                        style={{
                          width: 30,
                          height: 30,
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
                      <Typography.Text strong>{record.name || '-'}</Typography.Text>
                    </Space>
                  ),
                },
                {
                  title: '所属用户',
                  key: 'owner',
                  width: 170,
                  render: (_, record) => `${record.userNickname || '-'} (#${record.userId || '-'})`,
                },
                {
                  title: '来源',
                  dataIndex: 'isPreset',
                  width: 100,
                  render: (value) =>
                    value ? <Tag color="blue">预设</Tag> : <Tag color="default">自定义</Tag>,
                },
                {
                  title: '关联日记',
                  dataIndex: 'diaryCount',
                  width: 110,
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
                        description={`该标签下 ${record.diaryCount || 0} 篇日记将解除关联，确认删除吗？`}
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
              ]}
            />
          )}
        </Card>
      </Space>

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
          {!editingTag ? (
            <div>
              <Typography.Text>所属用户ID（可选）</Typography.Text>
              <InputNumber
                value={formState.userId || null}
                min={1}
                style={{ width: '100%', marginTop: 8 }}
                placeholder="留空则使用当前管理员ID"
                onChange={(value) =>
                  setFormState((prev) => ({ ...prev, userId: value ? String(value) : '' }))
                }
              />
            </div>
          ) : (
            <Typography.Text type="secondary">
              所属用户：{editingTag.userNickname || '-'} (#{editingTag.userId || '-'})
            </Typography.Text>
          )}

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
              maxLength={50}
              placeholder="例如：📚"
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, icon: event.target.value }))
              }
              style={{ marginTop: 8 }}
            />
          </div>

          <div>
            <Typography.Text>来源</Typography.Text>
            <Select
              value={formState.isPreset}
              onChange={(value) => setFormState((prev) => ({ ...prev, isPreset: value }))}
              style={{ width: '100%', marginTop: 8 }}
              options={[
                { label: '自定义', value: false },
                { label: '预设', value: true },
              ]}
            />
          </div>

          <div>
            <Typography.Text>颜色</Typography.Text>
            <div className="mb-color-grid">
              {COLOR_OPTIONS.map((color) => (
                <button
                  type="button"
                  key={color}
                  className={`mb-color-dot ${formState.color === color ? 'is-selected' : ''}`}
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

export default AdminTagsPage
