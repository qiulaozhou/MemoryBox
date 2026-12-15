import { useCallback, useEffect, useState } from 'react'
import {
  App,
  Button,
  Card,
  Empty,
  List,
  Pagination,
  Popconfirm,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import { MOOD_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { diaryService } from '../../services/diary'

function resolveTitle(diary) {
  if (diary?.title?.trim()) {
    return diary.title.trim()
  }
  const content = diary?.content || ''
  return content ? content.slice(0, 28) : '未命名日记'
}

function FavoritesPage({ onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionId, setActionId] = useState(0)
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [total, setTotal] = useState(0)

  const loadData = useCallback(async (nextPage, nextSize) => {
    setLoading(true)
    try {
      const data = await diaryService.getFavorites({ page: nextPage, size: nextSize })
      setRecords(Array.isArray(data?.records) ? data.records : [])
      setPage(data?.current || nextPage)
      setSize(data?.size || nextSize)
      setTotal(data?.total || 0)
      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载收藏夹失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadData(1, 10)
  }, [loadData])

  const cancelFavorite = async (diary) => {
    setActionId(diary.id)
    try {
      await diaryService.toggleFavorite(diary.id)
      message.success('已取消收藏')
      await loadData(page, size)
    } catch (error) {
      message.error(getErrorMessage(error, '取消收藏失败'))
    } finally {
      setActionId(0)
    }
  }

  return (
    <div className="mb-page">
      <Card
        className="mb-card mb-card-flex"
        title="收藏夹"
        extra={<Button onClick={() => loadData(page, size)}>刷新</Button>}
      >
        {loading ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : loadError && records.length === 0 ? (
          <Empty description={loadError} image={Empty.PRESENTED_IMAGE_SIMPLE}>
            <Button onClick={() => loadData(page, size)}>重试</Button>
          </Empty>
        ) : records.length === 0 ? (
          <Empty description="还没有收藏的日记" />
        ) : (
          <Space orientation="vertical" size={12} style={{ width: '100%' }}>
            <List
              dataSource={records}
              renderItem={(item) => (
                <List.Item>
                  <div className="mb-collect-card">
                    <button
                      type="button"
                      className="mb-collect-main"
                      onClick={() => onNavigate(`/diary/${item.id}`)}
                    >
                      <div className="mb-collect-title">{resolveTitle(item)}</div>
                      <div className="mb-collect-meta">
                        <span>{new Date(item.diaryDate).toLocaleDateString('zh-CN')}</span>
                        {item.mood && MOOD_MAP[item.mood] ? (
                          <span>
                            {MOOD_MAP[item.mood].emoji} {MOOD_MAP[item.mood].label}
                          </span>
                        ) : null}
                        <span>{item.wordCount || 0} 字</span>
                      </div>
                      <Typography.Paragraph
                        type="secondary"
                        ellipsis={{ rows: 2 }}
                        style={{ marginBottom: 0, marginTop: 8 }}
                      >
                        {item.content}
                      </Typography.Paragraph>
                      {(item.tags || []).length > 0 ? (
                        <Space size={6} wrap style={{ marginTop: 8 }}>
                          {item.tags.slice(0, 3).map((tag) => (
                            <Tag key={tag.id} color={tag.color || 'gold'}>
                              {tag.icon ? `${tag.icon} ` : ''}
                              {tag.name}
                            </Tag>
                          ))}
                        </Space>
                      ) : null}
                    </button>
                    <Space>
                      <Button size="small" onClick={() => onNavigate(`/diary/${item.id}`)}>
                        查看
                      </Button>
                      <Popconfirm
                        title="取消收藏"
                        description="确认从收藏夹移除这篇日记吗？"
                        okText="确认"
                        cancelText="取消"
                        onConfirm={() => cancelFavorite(item)}
                      >
                        <Button
                          size="small"
                          danger
                          loading={actionId === item.id}
                        >
                          取消收藏
                        </Button>
                      </Popconfirm>
                    </Space>
                  </div>
                </List.Item>
              )}
            />

            <Pagination
              current={page}
              pageSize={size}
              total={total}
              showSizeChanger
              pageSizeOptions={[10, 20, 50]}
              onChange={(nextPage, nextSize) => loadData(nextPage, nextSize)}
            />
          </Space>
        )}
      </Card>
    </div>
  )
}

export default FavoritesPage
