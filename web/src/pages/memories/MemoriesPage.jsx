import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, Card, Empty, Modal, Space, Spin, Tag, Typography } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { MOOD_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { aiService } from '../../services/ai'
import { diaryService } from '../../services/diary'

const SUMMARY_PERIODS = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'year', label: '本年' },
]

function getTitle(diary) {
  if (diary?.title?.trim()) {
    return diary.title.trim()
  }
  const content = diary?.content || ''
  return content.length > 24 ? `${content.slice(0, 24)}...` : content || '未命名日记'
}

function getExcerpt(diary) {
  const content = diary?.content || ''
  if (!content) {
    return '这一天写下了重要的片段。'
  }
  return content.length > 68 ? `${content.slice(0, 68)}...` : content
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

function getIsoWeekKey(inputDate = new Date()) {
  const date = new Date(
    Date.UTC(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate()),
  )
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

function getPeriodKey(periodType) {
  const now = new Date()
  if (periodType === 'week') {
    return getIsoWeekKey(now)
  }
  if (periodType === 'month') {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }
  return String(now.getFullYear())
}

function parseRecordDate(value) {
  if (!value) {
    return null
  }
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function MemoriesPage({ onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [loadError, setLoadError] = useState('')
  const [summaryPeriod, setSummaryPeriod] = useState('month')
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryModalOpen, setSummaryModalOpen] = useState(false)
  const [summaryData, setSummaryData] = useState(null)
  const [reminderStatus, setReminderStatus] = useState(null)
  const [reminderRecords, setReminderRecords] = useState([])

  const loadRecords = useCallback(async () => {
    setLoading(true)
    try {
      const today = new Date()
      const [data, status, history] = await Promise.all([
        diaryService.getOnThisDay(today.getMonth() + 1, today.getDate()),
        diaryService.getOnThisDayReminderStatus(),
        diaryService.getOnThisDayReminderRecords({ size: 20 }),
      ])
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => new Date(b.diaryDate) - new Date(a.diaryDate))
        : []
      setRecords(sorted)
      setReminderStatus(status || null)
      setReminderRecords(Array.isArray(history) ? history : [])
      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载回忆提醒失败')
      setLoadError(nextError)
      message.error(nextError)
      setRecords([])
      setReminderStatus(null)
      setReminderRecords([])
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('zh-CN', {
        month: 'long',
        day: 'numeric',
      }),
    [],
  )

  const reminderMetrics = useMemo(() => {
    const list = Array.isArray(reminderRecords) ? reminderRecords : []
    const now = new Date()
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - 29)

    const last30DaysCount = list.filter((item) => {
      const date = parseRecordDate(item?.remindDate)
      if (!date) {
        return false
      }
      return date >= start && date <= now
    }).length

    const monthCount = list.filter((item) => String(item?.remindDate || '').startsWith(monthPrefix)).length

    const totalDiaryCount = list.reduce((sum, item) => {
      return sum + Number(item?.diaryCount || 0)
    }, 0)

    return {
      last30DaysCount,
      monthCount,
      totalDiaryCount,
      latestDate: list[0]?.remindDate || '--',
    }
  }, [reminderRecords])

  const generateSummary = async (forceRegenerate = false) => {
    setSummaryModalOpen(true)
    setSummaryLoading(true)
    try {
      const periodKey = getPeriodKey(summaryPeriod)
      const data = await aiService.summary(summaryPeriod, periodKey, forceRegenerate)
      setSummaryData(data || null)
    } catch (error) {
      message.error(getErrorMessage(error, '生成 AI 时光总结失败'))
    } finally {
      setSummaryLoading(false)
    }
  }

  return (
    <div className="mb-page">
      <Card
        className="mb-card mb-card-flex"
        title="🕰️ 那年今日"
        extra={
          <Button icon={<ReloadOutlined />} onClick={loadRecords}>
            刷新
          </Button>
        }
      >
        <Typography.Text type="secondary">
          今天是 {todayLabel}，看看历史上的今天。
        </Typography.Text>

        {!loading && !loadError && reminderStatus ? (
          <div className="mb-reminder-status-card">
            <div className="mb-reminder-status-head">
              <Typography.Text strong>推送记录状态</Typography.Text>
              <Tag color={reminderStatus.pushedToday ? 'gold' : 'default'}>
                {reminderStatus.pushedToday ? '今日已记录' : '今日未记录'}
              </Tag>
            </div>
            <Typography.Text type="secondary">
              通知开关：{reminderStatus.notifyEnabled ? '已开启' : '已关闭'} ·
              今日匹配日记：{reminderStatus.diaryCount || 0} 篇 ·
              记录时间：{formatDateTime(reminderStatus.pushedAt)}
            </Typography.Text>

            <div className="mb-reminder-metrics">
              <div className="mb-reminder-metric">
                <div className="mb-reminder-metric-label">最近记录日期</div>
                <div className="mb-reminder-metric-value">{reminderMetrics.latestDate}</div>
              </div>
              <div className="mb-reminder-metric">
                <div className="mb-reminder-metric-label">近30天记录天数</div>
                <div className="mb-reminder-metric-value">{reminderMetrics.last30DaysCount}</div>
              </div>
              <div className="mb-reminder-metric">
                <div className="mb-reminder-metric-label">本月记录天数</div>
                <div className="mb-reminder-metric-value">{reminderMetrics.monthCount}</div>
              </div>
              <div className="mb-reminder-metric">
                <div className="mb-reminder-metric-label">累计匹配日记</div>
                <div className="mb-reminder-metric-value">{reminderMetrics.totalDiaryCount}</div>
              </div>
            </div>

            {reminderRecords.length > 0 ? (
              <div className="mb-reminder-history">
                {reminderRecords.slice(0, 5).map((item) => (
                  <div
                    key={`${item.remindDate}-${item.pushedAt || 'na'}`}
                    className="mb-reminder-history-row"
                  >
                    <span>{item.remindDate || '--'}</span>
                    <span>{item.diaryCount || 0} 篇</span>
                    <span>{formatDateTime(item.pushedAt)}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {loading ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : loadError ? (
          <Empty
            style={{ marginTop: 24 }}
            description={loadError}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button onClick={loadRecords}>重试</Button>
          </Empty>
        ) : records.length === 0 ? (
          <Empty
            style={{ marginTop: 24 }}
            description="今天还没有历史记录，继续记录吧 ✨"
          />
        ) : (
          <div className="mb-memory-list">
            {records.map((diary) => {
              const diaryDate = new Date(diary.diaryDate)
              const yearDiff = new Date().getFullYear() - diaryDate.getFullYear()
              const mood = diary.mood ? MOOD_MAP[diary.mood] : null
              return (
                <div key={diary.id} className="mb-memory-row">
                  <div className="mb-memory-years">
                    <div className="mb-memory-years-num">
                      {yearDiff <= 0 ? '今' : yearDiff}
                    </div>
                    <div className="mb-memory-years-label">
                      {yearDiff <= 0 ? '年' : '年前'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mb-memory-card"
                    onClick={() => onNavigate(`/diary/${diary.id}`)}
                  >
                    <div className="mb-memory-meta">
                      <span>{diaryDate.toLocaleDateString('zh-CN')}</span>
                      {mood ? (
                        <span>
                          {mood.emoji} {mood.label}
                        </span>
                      ) : null}
                    </div>
                    <div className="mb-memory-title">{getTitle(diary)}</div>
                    <div className="mb-memory-content">{getExcerpt(diary)}</div>
                    {(diary.tags || []).length > 0 ? (
                      <Space size={6} wrap style={{ marginTop: 8 }}>
                        {diary.tags.slice(0, 3).map((tag) => (
                          <Tag key={tag.id} color={tag.color || 'gold'}>
                            {tag.icon ? `${tag.icon} ` : ''}
                            {tag.name}
                          </Tag>
                        ))}
                      </Space>
                    ) : null}
                    <div className="mb-memory-link">查看完整日记 →</div>
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <div className="mb-memory-summary-card">
          <div className="mb-memory-summary-head">
            <div>
              <div className="mb-memory-summary-title">✨ AI 时光总结</div>
              <div className="mb-memory-summary-subtitle">自动生成周记 / 月记 / 年记</div>
            </div>
            <Button
              type="primary"
              onClick={() => generateSummary(false)}
              loading={summaryLoading}
            >
              生成
            </Button>
          </div>
          <Space size={8} wrap>
            {SUMMARY_PERIODS.map((period) => (
              <button
                key={period.value}
                type="button"
                className={`mb-summary-period-btn ${
                  summaryPeriod === period.value ? 'is-active' : ''
                }`}
                onClick={() => setSummaryPeriod(period.value)}
              >
                {period.label}
              </button>
            ))}
          </Space>
        </div>
      </Card>

      <Modal
        open={summaryModalOpen}
        width={760}
        title="AI 时光总结"
        onCancel={() => setSummaryModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setSummaryModalOpen(false)}>
            关闭
          </Button>,
          <Button
            key="refresh"
            type="primary"
            loading={summaryLoading}
            onClick={() => generateSummary(true)}
          >
            重新生成
          </Button>,
        ]}
      >
        {summaryLoading && !summaryData ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : !summaryData ? (
          <Empty description="暂无总结内容" />
        ) : (
          <Space orientation="vertical" size={14} style={{ width: '100%' }}>
            <Card size="small">
              <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                {summaryData.narrative || '暂无叙事总结'}
              </Typography.Paragraph>
            </Card>

            <Card
              size="small"
              title={`关键事件 (${summaryData.keyEvents?.length || 0})`}
            >
              {(summaryData.keyEvents || []).length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无关键事件" />
              ) : (
                <Space orientation="vertical" size={8} style={{ width: '100%' }}>
                  {(summaryData.keyEvents || []).map((item, index) => (
                    <button
                      type="button"
                      key={`${item.diaryId || index}-${item.date}`}
                      className="mb-summary-event-card"
                      onClick={() =>
                        item.diaryId ? onNavigate(`/diary/${item.diaryId}`) : null
                      }
                    >
                      <div className="mb-summary-event-top">
                        <span>{item.date}</span>
                        {item.mood && MOOD_MAP[item.mood] ? (
                          <span>
                            {MOOD_MAP[item.mood].emoji} {MOOD_MAP[item.mood].label}
                          </span>
                        ) : null}
                      </div>
                      <div className="mb-summary-event-title">{item.title || '无题'}</div>
                    </button>
                  ))}
                </Space>
              )}
            </Card>

            <Card size="small" title="心情分布">
              <Space size={[8, 8]} wrap>
                {Object.entries(summaryData.moodDistribution || {}).map(([mood, count]) => (
                  <Tag key={mood} color="gold">
                    {MOOD_MAP[mood]?.emoji || '🙂'} {MOOD_MAP[mood]?.label || mood} {count}
                  </Tag>
                ))}
                {!summaryData.moodDistribution ||
                Object.keys(summaryData.moodDistribution).length === 0 ? (
                  <Typography.Text type="secondary">暂无心情分布数据</Typography.Text>
                ) : null}
              </Space>
            </Card>
          </Space>
        )}
      </Modal>
    </div>
  )
}

export default MemoriesPage
