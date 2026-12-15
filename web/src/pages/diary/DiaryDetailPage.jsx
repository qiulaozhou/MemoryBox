import { useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Empty,
  Image,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import { MOOD_MAP, WEATHER_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { diaryService } from '../../services/diary'

function DiaryDetailPage({ diaryId, onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [diary, setDiary] = useState(null)

  const diaryDateText = useMemo(() => {
    if (!diary?.diaryDate) {
      return '--'
    }
    const date = new Date(diary.diaryDate)
    if (Number.isNaN(date.getTime())) {
      return diary.diaryDate
    }
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
  }, [diary?.diaryDate])

  useEffect(() => {
    const load = async () => {
      if (!diaryId) {
        setLoading(false)
        return
      }
      try {
        const data = await diaryService.getById(diaryId)
        setDiary(data)
      } catch (error) {
        message.error(getErrorMessage(error, '加载日记失败'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [diaryId, message])

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back()
      return
    }
    onNavigate('/timeline', { replace: true })
  }

  const toggleFavorite = async () => {
    if (!diary || processing) {
      return
    }
    setProcessing(true)
    try {
      await diaryService.toggleFavorite(diary.id)
      setDiary((prev) => ({
        ...prev,
        isFavorited: !prev.isFavorited,
      }))
      message.success('收藏状态已更新')
    } catch (error) {
      message.error(getErrorMessage(error, '收藏操作失败'))
    } finally {
      setProcessing(false)
    }
  }

  const handleDelete = () => {
    if (!diary || processing) {
      return
    }
    Modal.confirm({
      title: '删除日记',
      content: '确认删除这篇日记吗？删除后可在回收站恢复。',
      okButtonProps: { danger: true },
      okText: '删除',
      cancelText: '取消',
      onOk: async () => {
        setProcessing(true)
        try {
          await diaryService.remove(diary.id)
          message.success('已删除')
          onNavigate('/timeline', { replace: true })
        } catch (error) {
          message.error(getErrorMessage(error, '删除失败'))
        } finally {
          setProcessing(false)
        }
      },
    })
  }

  const handleShare = async () => {
    const url = window.location.origin + `/diary/${diaryId}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: diary?.title || '记忆盒子日记',
          text: diary?.content?.slice(0, 80) || '',
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        message.success('链接已复制')
      }
    } catch {
      message.warning('分享已取消')
    }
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

  if (!diary) {
    return (
      <div className="mb-page">
        <Card className="mb-card">
          <Empty description="日记不存在或已删除" />
        </Card>
      </div>
    )
  }

  const mood = diary.mood ? MOOD_MAP[diary.mood] : null
  const weather = diary.weather ? WEATHER_MAP[diary.weather] : null

  return (
    <div className="mb-page">
      <Card
        className="mb-card"
        title="日记详情"
        extra={
          <Space>
            <Button onClick={handleBack}>返回</Button>
            <Button onClick={() => onNavigate(`/diary/${diary.id}/edit`)}>
              编辑
            </Button>
            <Button onClick={toggleFavorite} loading={processing}>
              {diary.isFavorited ? '取消收藏' : '收藏'}
            </Button>
            <Button onClick={handleShare}>分享</Button>
            <Button danger onClick={handleDelete} loading={processing}>
              删除
            </Button>
          </Space>
        }
      >
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <div>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {diary.title || '未命名日记'}
            </Typography.Title>
            <Typography.Text type="secondary">{diaryDateText}</Typography.Text>
          </div>

          <Space wrap size={8}>
            {mood ? (
              <Tag color={mood.color}>
                {mood.emoji} {mood.label}
              </Tag>
            ) : null}
            {weather ? (
              <Tag>{weather.emoji} {weather.label}</Tag>
            ) : null}
            {diary.isPrivate ? <Tag color="gold">私密</Tag> : <Tag color="green">公开</Tag>}
            <Tag>{diary.wordCount || 0} 字</Tag>
          </Space>

          {(diary.tags || []).length ? (
            <Space wrap>
              {diary.tags.map((item) => (
                <Tag key={item.id} color={item.color || 'gold'}>
                  {item.icon ? `${item.icon} ` : ''}
                  {item.name}
                </Tag>
              ))}
            </Space>
          ) : null}

          <Typography.Paragraph className="mb-diary-detail-content">
            {diary.content}
          </Typography.Paragraph>

          {(diary.images || []).length ? (
            <Image.PreviewGroup>
              <div className="mb-image-grid">
                {diary.images.map((image) => (
                  <div key={image.id || image.url} className="mb-image-item">
                    <Image src={image.url} alt="diary" />
                  </div>
                ))}
              </div>
            </Image.PreviewGroup>
          ) : null}
        </Space>
      </Card>
    </div>
  )
}

export default DiaryDetailPage
