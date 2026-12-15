import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

const PERIOD_OPTIONS = [
  { label: '今日', value: 'today' },
  { label: '本月', value: 'month' },
]

function AdminAiStatsPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [period, setPeriod] = useState('month')
  const [stats, setStats] = useState(null)

  const load = useCallback(
    async (nextPeriod = period) => {
      setLoading(true)
      try {
        const data = await adminService.getAiStats(nextPeriod)
        setStats(data || null)
        setLoadError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载 AI 调用统计失败')
        setLoadError(nextError)
        message.error(nextError)
      } finally {
        setLoading(false)
      }
    },
    [message, period],
  )

  useEffect(() => {
    load(period)
  }, [load, period])

  const distributionRows = useMemo(() => {
    const rows = Object.entries(stats?.typeDistribution || {}).map(([type, count]) => ({
      type,
      count,
    }))
    const totalCalls = Number(stats?.totalCalls || 0)
    return rows
      .map((item) => ({
        ...item,
        percent: totalCalls > 0 ? Number(((item.count / totalCalls) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count)
  }, [stats?.typeDistribution, stats?.totalCalls])

  const avgTokensPerCall = useMemo(() => {
    const calls = Number(stats?.totalCalls || 0)
    const tokens = Number(stats?.totalTokensUsed || 0)
    if (!calls) return 0
    return Math.round(tokens / calls)
  }, [stats?.totalCalls, stats?.totalTokensUsed])

  const periodText = useMemo(() => {
    const current = PERIOD_OPTIONS.find((item) => item.value === period)
    return current?.label || period
  }, [period])

  return (
    <div className="mb-admin-page">
      <Space orientation="vertical" size={12} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        <Card
          className="mb-card mb-card-flex"
          extra={
            <Space>
              <Select
                value={period}
                style={{ width: 120 }}
                onChange={setPeriod}
                options={PERIOD_OPTIONS}
              />
              <Button onClick={() => load(period)}>刷新</Button>
            </Space>
          }
        >
          {loading ? (
            <div className="mb-center">
              <Spin />
            </div>
          ) : !stats ? (
            <Empty description={loadError || '暂无统计数据'}>
              <Button onClick={() => load(period)}>重试</Button>
            </Empty>
          ) : (
            <Row gutter={[16, 16]}>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="统计周期" value={periodText} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="总调用次数" value={stats.totalCalls || 0} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="Token 消耗" value={stats.totalTokensUsed || 0} />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card size="small">
                  <Statistic title="平均 Token / 次" value={avgTokensPerCall} />
                </Card>
              </Col>
            </Row>
          )}
        </Card>

        <Card className="mb-card" title="功能调用分布">
          <Table
            rowKey="type"
            loading={loading}
            dataSource={distributionRows}
            pagination={false}
            locale={{
              emptyText: loadError || '暂无数据',
            }}
            columns={[
              {
                title: '功能类型',
                dataIndex: 'type',
                render: (value) => <Tag>{value}</Tag>,
              },
              {
                title: '调用次数',
                dataIndex: 'count',
                width: 120,
              },
              {
                title: '占比',
                dataIndex: 'percent',
                render: (value) => (
                  <Space orientation="vertical" size={2} style={{ width: 220 }}>
                    <Progress
                      percent={Number(value || 0)}
                      size="small"
                      strokeColor="#c4872a"
                      railColor="#f0e7dc"
                      showInfo={false}
                    />
                    <Typography.Text type="secondary">{value || 0}%</Typography.Text>
                  </Space>
                ),
              },
            ]}
          />
        </Card>
      </Space>
    </div>
  )
}

export default AdminAiStatsPage
