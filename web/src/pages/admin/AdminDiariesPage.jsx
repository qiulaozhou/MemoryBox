import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  DatePicker,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd'
import { MOOD_MAP, MOOD_OPTIONS } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

const { RangePicker } = DatePicker

function AdminDiariesPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionId, setActionId] = useState(0)
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)

  const [keyword, setKeyword] = useState('')
  const [mood, setMood] = useState('')
  const [userId, setUserId] = useState('')
  const [dateRange, setDateRange] = useState(null)

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailDiary, setDetailDiary] = useState(null)

  const load = useCallback(
    async ({
      nextPage = 1,
      nextSize = 20,
      nextKeyword = '',
      nextMood = '',
      nextUserId = '',
      nextDateRange = null,
    } = {}) => {
      setLoading(true)
      try {
        const data = await adminService.getDiaries({
          page: nextPage,
          size: nextSize,
          keyword: nextKeyword || undefined,
          userId: nextUserId ? Number(nextUserId) : undefined,
          mood: nextMood || undefined,
          startDate: nextDateRange?.[0]?.format?.('YYYY-MM-DD'),
          endDate: nextDateRange?.[1]?.format?.('YYYY-MM-DD'),
        })
        setRecords(Array.isArray(data?.records) ? data.records : [])
        setPage(data?.current || nextPage)
        setSize(data?.size || nextSize)
        setTotal(data?.total || 0)
        setLoadError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载日记管理列表失败')
        setLoadError(nextError)
        message.error(nextError)
      } finally {
        setLoading(false)
      }
    },
    [message],
  )

  useEffect(() => {
    load()
  }, [load])

  const runWithCurrentFilters = useCallback(
    (nextPage = 1, nextSize = size) =>
      load({
        nextPage,
        nextSize,
        nextKeyword: keyword.trim(),
        nextMood: mood,
        nextUserId: userId,
        nextDateRange: dateRange,
      }),
    [keyword, mood, userId, dateRange, size, load],
  )

  const openDetail = useCallback(
    async (id) => {
      setDetailOpen(true)
      setDetailLoading(true)
      try {
        const data = await adminService.getDiaryById(id)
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

  const deleteDiary = useCallback(
    async (id) => {
      setActionId(id)
      try {
        await adminService.deleteDiary(id)
        message.success('日记已删除')
        await runWithCurrentFilters(page, size)
      } catch (error) {
        message.error(getErrorMessage(error, '删除日记失败'))
      } finally {
        setActionId(0)
      }
    },
    [message, page, runWithCurrentFilters, size],
  )

  const columns = useMemo(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        width: 70,
      },
      {
        title: '标题',
        dataIndex: 'title',
        render: (value, record) => value || record.content?.slice(0, 28) || '未命名日记',
      },
      {
        title: '用户',
        key: 'user',
        width: 140,
        render: (_, record) => `${record.userNickname || '-'} (#${record.userId || '-'})`,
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
          const moodMeta = value ? MOOD_MAP[value] : null
          if (!value) return '-'
          return <Tag>{moodMeta ? `${moodMeta.emoji} ${moodMeta.label}` : value}</Tag>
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
        width: 180,
        render: (_, record) => (
          <Space>
            <Button size="small" onClick={() => openDetail(record.id)}>
              查看
            </Button>
            <Popconfirm
              title="删除日记"
              description="确认永久删除这篇日记吗？"
              okButtonProps={{ danger: true }}
              onConfirm={() => deleteDiary(record.id)}
            >
              <Button size="small" danger loading={actionId === record.id}>
                删除
              </Button>
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [actionId, deleteDiary, openDetail],
  )

  return (
    <div className="mb-admin-page">
      <Card className="mb-card mb-card-flex" extra={<Button onClick={() => runWithCurrentFilters(page, size)}>刷新</Button>}>
        <Space wrap style={{ marginBottom: 12 }}>
          <Input.Search
            placeholder="关键词（标题/内容）"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onSearch={() => runWithCurrentFilters(1, size)}
            style={{ width: 240 }}
          />
          <Input
            placeholder="用户ID"
            value={userId}
            onChange={(event) => setUserId(event.target.value.replace(/\D/g, ''))}
            style={{ width: 120 }}
          />
          <Select
            value={mood}
            onChange={setMood}
            style={{ width: 180 }}
            options={[
              { label: '全部心情', value: '' },
              ...MOOD_OPTIONS.map((item) => ({
                label: `${item.emoji} ${item.label}`,
                value: item.value,
              })),
            ]}
          />
          <RangePicker value={dateRange} onChange={(value) => setDateRange(value || null)} />
          <Button type="primary" onClick={() => runWithCurrentFilters(1, size)}>
            查询
          </Button>
        </Space>

        {loading ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : loadError && records.length === 0 ? (
          <Empty description={loadError}>
            <Button onClick={() => runWithCurrentFilters(page, size)}>重试</Button>
          </Empty>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={records}
            pagination={{
              current: page,
              pageSize: size,
              total,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50],
              onChange: (nextPage, nextSize) => runWithCurrentFilters(nextPage, nextSize),
            }}
          />
        )}
      </Card>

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
              用户：{detailDiary.userNickname || '-'} (#{detailDiary.userId || '-'})
            </Typography.Text>
            <Typography.Text type="secondary">
              日期：{detailDiary.diaryDate || '-'} | 心情：
              {detailDiary.mood && MOOD_MAP[detailDiary.mood]
                ? `${MOOD_MAP[detailDiary.mood].emoji} ${MOOD_MAP[detailDiary.mood].label}`
                : detailDiary.mood || '-'}{' '}
              | 字数：{detailDiary.wordCount || 0}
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

export default AdminDiariesPage
