import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Descriptions,
  Empty,
  Modal,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd'
import { MOOD_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

function AdminUserDetailPage({ userId, onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [user, setUser] = useState(null)
  const [diaries, setDiaries] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [total, setTotal] = useState(0)

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailDiary, setDetailDiary] = useState(null)

  const loadUser = useCallback(async () => {
    const data = await adminService.getUserById(userId)
    setUser(data || null)
    return data
  }, [userId])

  const loadDiaries = useCallback(
    async (nextPage = 1, nextSize = size) => {
      try {
        const data = await adminService.getDiaries({
          page: nextPage,
          size: nextSize,
          userId: Number(userId),
        })
        setDiaries(Array.isArray(data?.records) ? data.records : [])
        setPage(data?.current || nextPage)
        setSize(data?.size || nextSize)
        setTotal(data?.total || 0)
      } catch (error) {
        message.error(getErrorMessage(error, '加载用户日记失败'))
      }
    },
    [message, size, userId],
  )

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const detail = await loadUser()
      if (!detail) {
        setLoadError('未找到该用户')
        return
      }
      await loadDiaries(1, size)
      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载用户详情失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [loadDiaries, loadUser, message, size])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const openDiaryDetail = useCallback(
    async (diaryId) => {
      setDetailOpen(true)
      setDetailLoading(true)
      try {
        const data = await adminService.getDiaryById(diaryId)
        setDetailDiary(data || null)
      } catch (error) {
        message.error(getErrorMessage(error, '加载日记详情失败'))
        setDetailDiary(null)
      } finally {
        setDetailLoading(false)
      }
    },
    [message],
  )

  const diaryColumns = useMemo(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        width: 70,
      },
      {
        title: '标题',
        dataIndex: 'title',
        render: (value, record) => value || record.content?.slice(0, 24) || '未命名日记',
      },
      {
        title: '日期',
        dataIndex: 'diaryDate',
        width: 120,
      },
      {
        title: '心情',
        dataIndex: 'mood',
        width: 120,
        render: (value) => {
          const mood = value ? MOOD_MAP[value] : null
          return mood ? `${mood.emoji} ${mood.label}` : value || '-'
        },
      },
      {
        title: '字数',
        dataIndex: 'wordCount',
        width: 80,
        render: (value) => value || 0,
      },
      {
        title: '私密',
        dataIndex: 'isPrivate',
        width: 90,
        render: (value) => (value ? <Tag color="orange">私密</Tag> : <Tag>公开</Tag>),
      },
      {
        title: '操作',
        key: 'actions',
        width: 90,
        render: (_, record) => (
          <Button size="small" onClick={() => openDiaryDetail(record.id)}>
            查看
          </Button>
        ),
      },
    ],
    [openDiaryDetail],
  )

  if (loading) {
    return (
      <Card className="mb-card">
        <div className="mb-center">
          <Spin />
        </div>
      </Card>
    )
  }

  if (!user) {
    return (
      <Card className="mb-card">
        <Empty description={loadError || '未找到用户'}>
          <Space>
            <Button onClick={() => onNavigate?.('/admin/users')}>返回用户列表</Button>
            <Button type="primary" onClick={loadAll}>
              重试
            </Button>
          </Space>
        </Empty>
      </Card>
    )
  }

  return (
    <div className="mb-admin-page">
      <Space orientation="vertical" size={12} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        <Card
          className="mb-card"
          title={`用户详情 #${user.id}`}
          extra={
            <Space>
              <Button onClick={() => onNavigate?.('/admin/users')}>返回用户列表</Button>
              <Button onClick={loadAll}>刷新</Button>
            </Space>
          }
        >
          <Descriptions bordered size="small" column={{ xs: 1, sm: 2, md: 3 }}>
            <Descriptions.Item label="昵称">{user.nickname || '-'}</Descriptions.Item>
            <Descriptions.Item label="角色">
              <Tag color={user.role === 'ADMIN' ? 'gold' : 'default'}>{user.role || 'USER'}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              {user.status === 1 ? <Tag color="green">正常</Tag> : <Tag color="red">已封禁</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="邮箱">{user.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="手机号">{user.phone || '-'}</Descriptions.Item>
            <Descriptions.Item label="用户ID">{user.id}</Descriptions.Item>
            <Descriptions.Item label="注册时间">
              {user.createdAt ? new Date(user.createdAt).toLocaleString('zh-CN') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间" span={2}>
              {user.updatedAt ? new Date(user.updatedAt).toLocaleString('zh-CN') : '-'}
            </Descriptions.Item>
          </Descriptions>
          <Typography.Text type="secondary" style={{ marginTop: 10, display: 'block' }}>
            已对接 /api/v1/admin/users/{'id'}，可直接查看单个用户信息。
          </Typography.Text>
        </Card>

        <Card className="mb-card mb-card-flex" title="用户日记列表">
          <Table
            rowKey="id"
            columns={diaryColumns}
            dataSource={diaries}
            locale={{ emptyText: '该用户暂无日记' }}
            pagination={{
              current: page,
              pageSize: size,
              total,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50],
              onChange: (nextPage, nextSize) => loadDiaries(nextPage, nextSize),
            }}
          />
        </Card>
      </Space>

      <Modal
        width={760}
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        title={`日记详情 #${detailDiary?.id || ''}`}
      >
        {detailLoading ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : !detailDiary ? (
          <Empty description="暂无详情" />
        ) : (
          <Space orientation="vertical" size={10} style={{ width: '100%' }}>
            <Typography.Text type="secondary">
              日期：{detailDiary.diaryDate || '-'} | 字数：{detailDiary.wordCount || 0} | 私密：
              {detailDiary.isPrivate ? '是' : '否'}
            </Typography.Text>
            <Card size="small" title={detailDiary.title || '未命名日记'}>
              <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                {detailDiary.content || '-'}
              </Typography.Paragraph>
            </Card>
          </Space>
        )}
      </Modal>
    </div>
  )
}

export default AdminUserDetailPage


