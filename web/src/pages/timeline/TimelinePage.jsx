import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Card, Empty, Space, Spin, Tag, Typography, message } from 'antd'
import VirtualList from '@rc-component/virtual-list'
import { MOOD_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { diaryService } from '../../services/diary'

const TEXT = {
  unknownMonth: '未知月份',
  unknownDate: '未知日期',
  untitled: '未命名日记',
  timelineLoadError: '加载时间轴失败',
  onThisDayLoadError: '加载那年今日失败',
  onThisDayLabel: '那年今日 · ON THIS DAY',
  yearsAgoSuffix: '年前的今天 · ',
  totalPrefix: ' · 共',
  totalSuffix: '篇',
  timelineTitle: '时间轴',
  retry: '重试',
  emptyTimeline: '还没有日记，先写下第一篇吧',
  loadingMore: '加载中...',
  continueLoad: '继续下滑可加载更多',
  noMore: '没有更多了',
  wordsSuffix: ' 字',
}

function getTimestamp(value) {
  const time = Date.parse(value || '')
  return Number.isNaN(time) ? 0 : time
}

function formatMonthLabel(dateString) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    return TEXT.unknownMonth
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

function formatDay(dateString) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    return '--'
  }
  return String(date.getDate()).padStart(2, '0')
}

function formatFullDate(dateString) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    return TEXT.unknownDate
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

function makeTitle(diary) {
  if (diary.title && diary.title.trim()) {
    return diary.title
  }
  const content = diary.content || ''
  if (!content.trim()) {
    return TEXT.untitled
  }
  return content.length > 24 ? `${content.slice(0, 24)}...` : content
}

function sortDiaries(list) {
  return [...list].sort((a, b) => {
    const diff = getTimestamp(b.diaryDate) - getTimestamp(a.diaryDate)
    if (diff !== 0) {
      return diff
    }
    return (b.id || 0) - (a.id || 0)
  })
}

function buildTimelineRows(grouped) {
  const rows = []
  grouped.forEach((group) => {
    rows.push({
      type: 'month',
      key: `month-${group.key}`,
      monthLabel: group.monthLabel,
    })
    group.diaries.forEach((diary) => {
      rows.push({
        type: 'diary',
        key: `diary-${diary.id}`,
        diary,
      })
    })
  })
  return rows
}

function TimelinePage({ onNavigate }) {
  const [records, setRecords] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [onThisDayItems, setOnThisDayItems] = useState([])
  const [timelineHeight, setTimelineHeight] = useState(320)
  const [reachedListEnd, setReachedListEnd] = useState(false)

  const cursorRef = useRef({ nextCursorDate: null, nextCursorId: null })
  const timelineHostRef = useRef(null)

  const loadTimeline = useCallback(async ({ append } = { append: false }) => {
    try {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }

      const params = append
        ? {
            cursorDate: cursorRef.current.nextCursorDate || undefined,
            cursorId: cursorRef.current.nextCursorId || undefined,
            size: 20,
          }
        : { size: 20 }

      const data = await diaryService.getTimeline(params)
      const incoming = data?.records || []
      const nextHasMore = Boolean(data?.hasMore)

      setRecords((prev) => (append ? [...prev, ...incoming] : incoming))
      setLoadError('')
      setHasMore(nextHasMore)
      if (!append || nextHasMore) {
        setReachedListEnd(false)
      }

      cursorRef.current = {
        nextCursorDate: data?.nextCursorDate || null,
        nextCursorId: data?.nextCursorId || null,
      }
    } catch (error) {
      const nextError = getErrorMessage(error, TEXT.timelineLoadError)
      if (append) {
        message.error(nextError)
      } else {
        setLoadError(nextError)
      }
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  const loadOnThisDay = useCallback(async () => {
    try {
      const now = new Date()
      const month = now.getMonth() + 1
      const day = now.getDate()
      const data = await diaryService.getOnThisDay(month, day)
      setOnThisDayItems(Array.isArray(data) ? data : [])
    } catch (error) {
      message.error(getErrorMessage(error, TEXT.onThisDayLoadError))
    }
  }, [])

  const handleTimelineScroll = useCallback(
    (event) => {
      const target = event.currentTarget
      const remain = target.scrollHeight - target.scrollTop - target.clientHeight

      if (!hasMore) {
        setReachedListEnd(remain <= 24)
        return
      }

      if (loadingMore || loading || loadError) {
        return
      }

      if (remain < 200) {
        loadTimeline({ append: true })
      }
    },
    [hasMore, loadingMore, loading, loadError, loadTimeline],
  )

  useEffect(() => {
    loadTimeline({ append: false })
    loadOnThisDay()
  }, [loadOnThisDay, loadTimeline])

  useEffect(() => {
    const host = timelineHostRef.current
    if (!host) {
      return undefined
    }

    const update = () => {
      const nextHeight = Math.max(320, Math.floor(host.clientHeight || 0))
      setTimelineHeight(nextHeight)
    }

    update()

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => update())
      resizeObserver.observe(host)
    }

    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [onThisDayItems.length, records.length])

  const sortedRecords = useMemo(() => sortDiaries(records), [records])

  const grouped = useMemo(() => {
    const map = new Map()

    sortedRecords.forEach((item) => {
      const date = new Date(item.diaryDate)
      if (Number.isNaN(date.getTime())) {
        const key = 'unknown'
        const group = map.get(key) || {
          key,
          monthLabel: TEXT.unknownMonth,
          diaries: [],
        }
        group.diaries.push(item)
        map.set(key, group)
        return
      }

      const month = date.getMonth() + 1
      const key = `${date.getFullYear()}-${String(month).padStart(2, '0')}`
      const group = map.get(key) || {
        key,
        monthLabel: formatMonthLabel(item.diaryDate),
        diaries: [],
      }
      group.diaries.push(item)
      map.set(key, group)
    })

    return Array.from(map.values())
  }, [sortedRecords])

  const timelineRows = useMemo(() => buildTimelineRows(grouped), [grouped])

  const onThisDayHighlight = useMemo(() => {
    if (!onThisDayItems.length) {
      return null
    }
    return sortDiaries(onThisDayItems)[0]
  }, [onThisDayItems])

  const onThisDayYearsAgo = useMemo(() => {
    if (!onThisDayHighlight?.diaryDate) {
      return null
    }
    const date = new Date(onThisDayHighlight.diaryDate)
    if (Number.isNaN(date.getTime())) {
      return null
    }
    return Math.max(0, new Date().getFullYear() - date.getFullYear())
  }, [onThisDayHighlight])

  return (
    <div className="mb-page mb-page-timeline">
      {onThisDayHighlight ? (
        <button
          type="button"
          className="mb-on-this-day-banner"
          onClick={() => onNavigate(`/diary/${onThisDayHighlight.id}`)}
        >
          <div className="mb-on-this-day-icon">🕰️</div>
          <div className="mb-on-this-day-content">
            <div className="mb-on-this-day-label">{TEXT.onThisDayLabel}</div>
            <div className="mb-on-this-day-title">{`「${makeTitle(onThisDayHighlight)}」`}</div>
            <div className="mb-on-this-day-meta">
              {onThisDayYearsAgo ? `${onThisDayYearsAgo}${TEXT.yearsAgoSuffix}` : ''}
              {formatFullDate(onThisDayHighlight.diaryDate)}
              {`${TEXT.totalPrefix}${onThisDayItems.length}${TEXT.totalSuffix}`}
            </div>
          </div>
          <div className="mb-on-this-day-arrow">›</div>
        </button>
      ) : null}

      <Card className="mb-card mb-timeline-card" title={TEXT.timelineTitle}>
        {loading ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : loadError ? (
          <Empty description={loadError} image={Empty.PRESENTED_IMAGE_SIMPLE}>
            <Button onClick={() => loadTimeline({ append: false })}>{TEXT.retry}</Button>
          </Empty>
        ) : timelineRows.length === 0 ? (
          <Empty description={TEXT.emptyTimeline} />
        ) : (
          <div className="mb-timeline-shell">
            <div ref={timelineHostRef} className="mb-timeline-virtual-host">
              <VirtualList
                data={timelineRows}
                height={timelineHeight}
                itemHeight={116}
                itemKey="key"
                className="mb-timeline-virtual"
                onScroll={handleTimelineScroll}
              >
                {(row) => {
                  if (row.type === 'month') {
                    return (
                      <div className="mb-tl-row mb-tl-month-row">
                        <div className="mb-tl-left">
                          <span className="mb-tl-month-label">{row.monthLabel}</span>
                        </div>
                        <div className="mb-tl-mid">
                          <span className="mb-tl-line mb-tl-line-short" />
                          <span className="mb-tl-dot mb-tl-dot-month" />
                          <span className="mb-tl-line" />
                        </div>
                        <div className="mb-tl-right" />
                      </div>
                    )
                  }

                  const diary = row.diary
                  return (
                    <div className="mb-tl-row mb-tl-entry-row">
                      <div className="mb-tl-left">
                        <span className="mb-tl-day">{formatDay(diary.diaryDate)}</span>
                      </div>
                      <div className="mb-tl-mid">
                        <span className="mb-tl-line" />
                        <span className="mb-tl-dot" />
                        <span className="mb-tl-line" />
                      </div>
                      <div className="mb-tl-right">
                        <button
                          type="button"
                          className="mb-diary-card"
                          onClick={() => onNavigate(`/diary/${diary.id}`)}
                        >
                          <div className="mb-diary-content">
                            <div className="mb-diary-title-row">
                              <Typography.Text strong>{makeTitle(diary)}</Typography.Text>
                              {diary.mood && MOOD_MAP[diary.mood] ? (
                                <span>
                                  {MOOD_MAP[diary.mood].emoji} {MOOD_MAP[diary.mood].label}
                                </span>
                              ) : null}
                            </div>
                            <Typography.Paragraph
                              type="secondary"
                              ellipsis={{ rows: 2 }}
                              style={{ marginBottom: 8 }}
                            >
                              {diary.content}
                            </Typography.Paragraph>
                            <div className="mb-diary-meta">
                              <Space size={6} wrap>
                                {(diary.tags || []).map((tag) => (
                                  <Tag key={tag.id} color={tag.color || 'gold'}>
                                    {tag.icon ? `${tag.icon} ` : ''}
                                    {tag.name}
                                  </Tag>
                                ))}
                              </Space>
                              <Typography.Text type="secondary">
                                {`${diary.wordCount || 0}${TEXT.wordsSuffix}`}
                              </Typography.Text>
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )
                }}
              </VirtualList>
            </div>

            {loadingMore || hasMore || reachedListEnd ? (
              <div className="mb-load-more mb-timeline-status">
                {loadingMore ? (
                  <Space size={8}>
                    <Spin size="small" />
                    <Typography.Text type="secondary">{TEXT.loadingMore}</Typography.Text>
                  </Space>
                ) : hasMore ? (
                  <Typography.Text type="secondary">{TEXT.continueLoad}</Typography.Text>
                ) : (
                  <Typography.Text type="secondary">{TEXT.noMore}</Typography.Text>
                )}
              </div>
            ) : null}
          </div>
        )}
      </Card>
    </div>
  )
}

export default TimelinePage
