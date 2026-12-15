import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, Card, Col, Empty, Row, Space, Spin, Typography } from 'antd'
import dayjs from 'dayjs'
import ReactECharts from 'echarts-for-react'
import { MOOD_MAP } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { statsService } from '../../services/stats'

function formatWords(value) {
  const words = Number(value || 0)
  if (words >= 10000) {
    return `${(words / 10000).toFixed(1)}w`
  }
  return String(words)
}

function getHeatmapColor(count) {
  if (count <= 0) return '#F0EBE3'
  if (count === 1) return '#F5D5A0'
  if (count === 2) return '#E8B86D'
  return '#C4872A'
}

function describeMoodScore(score) {
  const num = Number(score || 0)
  if (num >= 0.6) return '整体偏积极'
  if (num >= 0.2) return '状态较平稳'
  if (num > -0.2) return '平稳波动'
  if (num > -0.6) return '有些低落'
  return '明显低落'
}

function buildTrendOption(points, highSpot, lowSpot) {
  const labels = points.map((item) => item.label)
  const values = points.map((item) => item.score)

  const markPointData = []
  if (highSpot?.date && Number.isFinite(Number(highSpot?.moodScore))) {
    const index = points.findIndex((item) => item.date === highSpot.date)
    if (index >= 0) {
      markPointData.push({
        name: '高点',
        coord: [labels[index], Number(highSpot.moodScore)],
        value: '高点',
        itemStyle: { color: '#d97706' },
      })
    }
  }
  if (lowSpot?.date && Number.isFinite(Number(lowSpot?.moodScore))) {
    const index = points.findIndex((item) => item.date === lowSpot.date)
    if (index >= 0) {
      markPointData.push({
        name: '低点',
        coord: [labels[index], Number(lowSpot.moodScore)],
        value: '低点',
        itemStyle: { color: '#8b5e3c' },
      })
    }
  }

  return {
    color: ['#c4872a'],
    grid: {
      left: 48,
      right: 20,
      top: 24,
      bottom: 36,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(45,36,29,0.88)',
      borderWidth: 0,
      textStyle: {
        color: '#fff',
      },
      formatter(params) {
        const first = Array.isArray(params) ? params[0] : params
        const dataIndex = Number(first?.dataIndex ?? -1)
        if (dataIndex < 0 || dataIndex >= points.length) {
          return ''
        }
        const point = points[dataIndex]
        const score = Number(point.score || 0)
        return [
          dayjs(point.date).format('YYYY-MM-DD'),
          `情绪值：${score.toFixed(2)}`,
          `状态：${describeMoodScore(score)}`,
          `当天记录：${point.diaryCount} 篇`,
        ].join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e7ddcf' } },
      axisLabel: { color: '#7f756d', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      min: -1,
      max: 1,
      interval: 0.5,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#f0e8dc' } },
      axisLabel: {
        color: '#7f756d',
        formatter(value) {
          if (value === 1) return '积极'
          if (value === 0) return '平稳'
          if (value === -1) return '低落'
          return ''
        },
      },
    },
    series: [
      {
        type: 'line',
        smooth: 0.35,
        symbol: 'circle',
        symbolSize: 6,
        data: values,
        connectNulls: false,
        lineStyle: {
          width: 3,
          color: '#c4872a',
        },
        itemStyle: {
          color: '#c4872a',
          borderColor: '#fff',
          borderWidth: 1,
        },
        areaStyle: {
          color: 'rgba(196, 135, 42, 0.15)',
        },
        markPoint:
          markPointData.length > 0
            ? {
                symbol: 'pin',
                symbolSize: 46,
                label: {
                  color: '#fff',
                  fontSize: 11,
                  formatter: '{b}',
                },
                data: markPointData,
              }
            : undefined,
      },
    ],
  }
}

function StatsPage({ onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [insights, setInsights] = useState(null)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [overviewData, insightData] = await Promise.all([
        statsService.getOverview(),
        statsService.getInsights(),
      ])
      setStats(overviewData)
      setInsights(insightData)
      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载统计失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    load()
  }, [load])

  const heatmapRows = useMemo(() => {
    if (!Array.isArray(stats?.weeklyHeatmap)) return []
    const rows = [[], [], [], [], [], [], []]
    stats.weeklyHeatmap.forEach((item, index) => {
      rows[index % 7].push(item)
    })
    return rows
  }, [stats?.weeklyHeatmap])

  const moodBars = useMemo(() => {
    const raw = stats?.moodDistribution || {}
    const items = Object.entries(raw).filter(([, count]) => Number(count) > 0)
    items.sort((a, b) => Number(b[1]) - Number(a[1]))
    const max = Math.max(1, ...items.map(([, count]) => Number(count)))
    return items.map(([mood, count]) => ({
      mood,
      count: Number(count),
      rate: (Number(count) / max) * 100,
    }))
  }, [stats?.moodDistribution])

  const monthTrend = useMemo(() => {
    if (!Array.isArray(stats?.weeklyHeatmap) || stats.weeklyHeatmap.length === 0) return []

    const monthCountMap = new Map()
    stats.weeklyHeatmap.forEach((item) => {
      const monthKey = dayjs(item.date).format('YYYY-MM')
      monthCountMap.set(monthKey, (monthCountMap.get(monthKey) || 0) + Number(item.count || 0))
    })

    const months = []
    for (let i = 11; i >= 0; i -= 1) {
      const month = dayjs().subtract(i, 'month')
      const key = month.format('YYYY-MM')
      months.push({
        key,
        label: month.format('M月'),
        value: monthCountMap.get(key) || 0,
        isCurrent: i === 0,
      })
    }

    const max = Math.max(1, ...months.map((item) => item.value))
    return months.map((item) => ({
      ...item,
      height: `${Math.max(8, (item.value / max) * 100)}%`,
    }))
  }, [stats?.weeklyHeatmap])

  const moodTrendPoints = useMemo(() => {
    const raw = Array.isArray(insights?.moodTrend) ? insights.moodTrend : []
    return raw.map((item) => ({
      date: item.date,
      label: dayjs(item.date).format('M/D'),
      score: Number(item?.movingAvg7 ?? item?.moodScore ?? 0),
      diaryCount: Number(item?.diaryCount || 0),
    }))
  }, [insights?.moodTrend])

  const moodTrendOption = useMemo(
    () => buildTrendOption(moodTrendPoints, insights?.highSpot, insights?.lowSpot),
    [moodTrendPoints, insights?.highSpot, insights?.lowSpot],
  )

  const peakDays = Array.isArray(insights?.peakDays) ? insights.peakDays : []

  const openDiaryDetail = useCallback(
    (diaryId) => {
      if (!diaryId || !onNavigate) {
        return
      }
      onNavigate(`/diary/${diaryId}?from=stats`)
    },
    [onNavigate],
  )

  const handleTrendChartClick = useCallback(
    (params) => {
      if (!params || params.componentType !== 'markPoint') {
        return
      }
      if (params.name === '高点') {
        openDiaryDetail(insights?.highSpot?.diaryId)
      }
      if (params.name === '低点') {
        openDiaryDetail(insights?.lowSpot?.diaryId)
      }
    },
    [insights?.highSpot?.diaryId, insights?.lowSpot?.diaryId, openDiaryDetail],
  )

  const renderTrendSpot = (label, spot, cls) => {
    if (!spot) {
      return (
        <div className={`mb-trend-spot ${cls}`}>
          <div className="mb-trend-spot-title">{label}</div>
          <div className="mb-trend-spot-empty">暂无数据</div>
        </div>
      )
    }

    return (
      <button
        type="button"
        className={`mb-trend-spot ${cls} ${spot.diaryId ? 'is-clickable' : ''}`}
        onClick={() => openDiaryDetail(spot.diaryId)}
        disabled={!spot.diaryId}
      >
        <div className="mb-trend-spot-title">{label}</div>
        <div className="mb-trend-spot-date">{dayjs(spot.date).format('YYYY-MM-DD')}</div>
        <div className="mb-trend-spot-main">{spot.title || '当日记录'}</div>
        <div className="mb-trend-spot-score">
          情绪值 {Number(spot.moodScore || 0).toFixed(2)} · {describeMoodScore(spot.moodScore)}
        </div>
      </button>
    )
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

  if (!stats) {
    return (
      <div className="mb-page">
        <Card className="mb-card">
          <Empty description={loadError || '统计数据加载失败'}>
            <Button onClick={load}>重试</Button>
          </Empty>
        </Card>
      </div>
    )
  }

  return (
    <div className="mb-page">
      <Space orientation="vertical" size={16} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        <Card className="mb-card" title="数据统计" extra={<Button onClick={load}>刷新</Button>}>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}>
              <Card size="small">
                <Typography.Text type="secondary">总日记数</Typography.Text>
                <div className="mb-stat-number">{stats.totalDiaries || 0}</div>
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small">
                <Typography.Text type="secondary">连续记录天数</Typography.Text>
                <div className="mb-stat-number">{stats.currentStreakDays || 0}</div>
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small">
                <Typography.Text type="secondary">累计字数</Typography.Text>
                <div
                  className="mb-stat-number"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  {formatWords(stats.totalWords)}
                </div>
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small">
                <Typography.Text type="secondary">最长连续天数</Typography.Text>
                <div className="mb-stat-number">{stats.maxStreakDays || 0}</div>
              </Card>
            </Col>
          </Row>
        </Card>

        <Card className="mb-card" title="记录热力图 · 近52周">
          <div className="mb-heatmap-wrap">
            <div className="mb-heatmap-grid">
              {heatmapRows.map((row, rowIndex) => (
                <div key={`row-${rowIndex}`} className="mb-heatmap-row">
                  {row.map((item) => (
                    <div
                      key={item.date}
                      className="mb-heatmap-cell"
                      style={{ backgroundColor: getHeatmapColor(item.count) }}
                      title={`${item.date}：${item.count}`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mb-heatmap-legend">
              <span>少</span>
              <i style={{ background: '#F0EBE3' }} />
              <i style={{ background: '#F5D5A0' }} />
              <i style={{ background: '#E8B86D' }} />
              <i style={{ background: '#C4872A' }} />
              <span>多</span>
            </div>
          </div>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={10}>
            <Card className="mb-card" title="心情分布 · 近30天">
              <Space orientation="vertical" size={12} style={{ width: '100%' }}>
                {moodBars.length === 0 ? (
                  <Empty description="暂无心情数据" />
                ) : (
                  moodBars.map((item) => {
                    const mood = MOOD_MAP[item.mood]
                    return (
                      <div key={item.mood} className="mb-mood-row">
                        <div className="mb-mood-name">
                          <span>{mood?.emoji || '😶'}</span>
                          <span>{mood?.label || item.mood}</span>
                        </div>
                        <div className="mb-mood-bar">
                          <div style={{ width: `${item.rate}%` }} />
                        </div>
                        <div className="mb-mood-count">{item.count}</div>
                      </div>
                    )
                  })
                )}
              </Space>
            </Card>
          </Col>
          <Col xs={24} md={14}>
            <Card className="mb-card" title="月度趋势 · 最近12个月">
              <div className="mb-month-bars">
                {monthTrend.map((item) => (
                  <div key={item.key} className="mb-month-col">
                    <div className="mb-month-bar-track">
                      <div
                        className={`mb-month-bar ${item.isCurrent ? 'is-current' : ''}`}
                        style={{ height: item.height }}
                        title={`${item.key}: ${item.value} 篇`}
                      />
                    </div>
                    <span className={item.isCurrent ? 'is-current' : ''}>{item.label}</span>
                  </div>
                ))}
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="mb-card" title="情绪趋势">
          <div className="mb-insight-metrics mb-insight-metrics-simple">
            <div className="mb-insight-metric">
              <div className="mb-insight-metric-label">近30天主导心情</div>
              <div className="mb-insight-metric-value">
                {MOOD_MAP[insights?.dominantMood]?.label || insights?.dominantMood || '暂无'}
              </div>
            </div>
            <div className="mb-insight-metric">
              <div className="mb-insight-metric-label">活跃天数（近30天）</div>
              <div className="mb-insight-metric-value">{insights?.activeDays30 || 0}</div>
            </div>
          </div>

          {moodTrendPoints.length === 0 ? (
            <Empty description="暂无趋势数据" />
          ) : (
            <>
              <div className="mb-trend-chart-wrap">
                <ReactECharts
                  option={moodTrendOption}
                  style={{ width: '100%', height: 320 }}
                  notMerge
                  lazyUpdate
                  onEvents={{ click: handleTrendChartClick }}
                />
              </div>
              <Typography.Text type="secondary">
                情绪值是根据每日心情做的趋势平滑，范围约为 -1 到 1，越高代表整体状态越积极。
              </Typography.Text>
            </>
          )}

          <div className="mb-trend-spots">
            {renderTrendSpot('最近高点', insights?.highSpot, 'is-high')}
            {renderTrendSpot('最近低点', insights?.lowSpot, 'is-low')}
          </div>
        </Card>

        <Card className="mb-card" title="高峰记录日（近90天）">
          {peakDays.length === 0 ? (
            <Empty description="暂无高峰日数据" />
          ) : (
            <Space orientation="vertical" size={10} style={{ width: '100%' }}>
              {peakDays.map((item) => {
                const row = (
                  <div className="mb-peak-day-row">
                    <div className="mb-peak-day-date">{dayjs(item.date).format('YYYY-MM-DD')}</div>
                    <div className="mb-peak-day-main">
                      <div className="mb-peak-day-title">{item.summary || '记录密集日'}</div>
                      <div className="mb-peak-day-meta">
                        <span>{item.diaryCount} 篇</span>
                        <span>{item.wordCount} 字</span>
                      </div>
                    </div>
                  </div>
                )

                if (item.diaryId) {
                  return (
                    <button
                      type="button"
                      key={item.date}
                      className="mb-peak-day-action"
                      onClick={() => openDiaryDetail(item.diaryId)}
                    >
                      {row}
                    </button>
                  )
                }

                return <div key={item.date}>{row}</div>
              })}
            </Space>
          )}
        </Card>
      </Space>
    </div>
  )
}

export default StatsPage
