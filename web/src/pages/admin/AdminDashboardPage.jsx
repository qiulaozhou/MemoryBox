import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

function AdminDashboardPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [overview, setOverview] = useState(null)
  const [recentUsers, setRecentUsers] = useState([])
  const [aiRows, setAiRows] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [overviewData, usersData, aiStats] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers({ page: 1, size: 5 }),
        adminService.getAiStats('today'),
      ])

      setOverview(overviewData || null)
      setRecentUsers(Array.isArray(usersData?.records) ? usersData.records : [])

      const distribution = Object.entries(aiStats?.typeDistribution || {}).map(([type, count]) => ({
        type,
        count,
      }))
      const total = Number(aiStats?.totalCalls || 0)
      setAiRows(
        distribution
          .map((item) => ({
            ...item,
            percent: total > 0 ? Number(((item.count / total) * 100).toFixed(1)) : 0,
          }))
          .sort((a, b) => b.count - a.count),
      )

      setLoadError('')
    } catch (error) {
      const nextError = getErrorMessage(error, '加载管理概览失败')
      setLoadError(nextError)
      message.error(nextError)
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    load()
  }, [load])

  const userColumns = useMemo(
    () => [
      {
        title: '用户',
        dataIndex: 'nickname',
        render: (value, record) => value || record.email || record.phone || '-',
      },
      {
        title: '角色',
        dataIndex: 'role',
        width: 96,
        render: (value) => (
          <Tag color={value === 'ADMIN' ? 'gold' : 'default'}>{value || 'USER'}</Tag>
        ),
      },
      {
        title: '状态',
        dataIndex: 'status',
        width: 96,
        render: (value) =>
          value === 1 ? <Tag color="green">正常</Tag> : <Tag color="red">封禁</Tag>,
      },
      {
        title: '注册时间',
        dataIndex: 'createdAt',
        width: 170,
        render: (value) => (value ? new Date(value).toLocaleString('zh-CN') : '-'),
      },
    ],
    [],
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

  if (!overview) {
    return (
      <Card className="mb-card">
        <Empty description={loadError || '暂无概览数据'}>
          <Button onClick={load}>重试</Button>
        </Empty>
      </Card>
    )
  }

  return (
    <div className="mb-admin-page">
      <Space orientation="vertical" size={12} style={{ width: '100%', flex: 1, minHeight: 0 }}>
        <Card className="mb-card" extra={<Button onClick={load}>刷新</Button>}>
        <Row gutter={[16, 16]}>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="注册用户总数" value={overview.totalUsers || 0} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="今日活跃用户" value={overview.activeUsersToday || 0} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="日记总数" value={overview.totalDiaries || 0} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="今日AI调用" value={overview.aiCallsToday || 0} />
            </Card>
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]} style={{ marginTop: 12 }}>
        <Col xs={24} md={10}>
          <Card className="mb-card" title="AI功能使用分布（今日）">
            <Table
              rowKey="type"
              dataSource={aiRows}
              pagination={false}
              locale={{ emptyText: '暂无数据' }}
              columns={[
                {
                  title: '功能类型',
                  dataIndex: 'type',
                  render: (value) => <Tag>{value}</Tag>,
                },
                {
                  title: '次数',
                  dataIndex: 'count',
                  width: 80,
                },
                {
                  title: '占比',
                  dataIndex: 'percent',
                  render: (value) => (
                    <div style={{ minWidth: 160 }}>
                      <Progress
                        percent={Number(value || 0)}
                        size="small"
                        strokeColor="#c4872a"
                        railColor="#f0e7dc"
                      />
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} md={14}>
          <Card className="mb-card" title="最近用户">
            <Table
              rowKey="id"
              dataSource={recentUsers}
              columns={userColumns}
              pagination={false}
              locale={{ emptyText: '暂无用户' }}
            />
            <Typography.Text type="secondary">
              仅展示最近注册的 5 位用户，完整列表请前往「用户管理」。
            </Typography.Text>
          </Card>
        </Col>
      </Row>
      </Space>
    </div>
  )
}

export default AdminDashboardPage
