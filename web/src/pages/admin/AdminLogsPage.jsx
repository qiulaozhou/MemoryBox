import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, Card, DatePicker, Empty, Select, Space, Spin, Table, Tag, Typography } from 'antd'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

const { RangePicker } = DatePicker

const ACTION_META = {
  BAN_USER: { text: '封禁用户', color: 'red' },
  UNBAN_USER: { text: '解封用户', color: 'blue' },
  DELETE_DIARY: { text: '删除日记', color: 'volcano' },
  VIEW_PRIVATE_DIARY: { text: '查看私密日记', color: 'gold' },
  RESET_PASSWORD: { text: '重置密码', color: 'purple' },
}

function AdminLogsPage() {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [type, setType] = useState('')
  const [dateRange, setDateRange] = useState(null)

  const load = useCallback(
    async ({ nextPage = 1, nextSize = 20, nextType = '', nextDateRange = null } = {}) => {
      setLoading(true)
      try {
        const data = await adminService.getLogs({
          page: nextPage,
          size: nextSize,
          type: nextType || undefined,
          startDate: nextDateRange?.[0]?.format?.('YYYY-MM-DD'),
          endDate: nextDateRange?.[1]?.format?.('YYYY-MM-DD'),
        })
        setRecords(Array.isArray(data?.records) ? data.records : [])
        setPage(data?.current || nextPage)
        setSize(data?.size || nextSize)
        setTotal(data?.total || 0)
        setLoadError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载操作日志失败')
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
        nextType: type,
        nextDateRange: dateRange,
      }),
    [dateRange, load, size, type],
  )

  const columns = useMemo(
    () => [
      {
        title: '时间',
        dataIndex: 'time',
        width: 180,
        render: (value) => (value ? new Date(value).toLocaleString('zh-CN') : '-'),
      },
      {
        title: '操作人',
        dataIndex: 'operator',
        width: 120,
        render: (value) => value || '-',
      },
      {
        title: '操作类型',
        dataIndex: 'action',
        width: 180,
        render: (value) => {
          if (!value) return '-'
          const meta = ACTION_META[value] || { text: value, color: 'default' }
          return <Tag color={meta.color}>{meta.text}</Tag>
        },
      },
      {
        title: '目标',
        dataIndex: 'target',
        render: (value) => value || '-',
      },
      {
        title: 'IP',
        dataIndex: 'ip',
        width: 140,
        render: (value) => value || '-',
      },
    ],
    [],
  )

  return (
    <div className="mb-admin-page">
      <Card className="mb-card mb-card-flex" extra={<Button onClick={() => runWithCurrentFilters(page, size)}>刷新</Button>}>
        <Space wrap style={{ marginBottom: 12 }}>
          <Select
            value={type}
            onChange={setType}
            style={{ width: 180 }}
            options={[
              { label: '全部类型', value: '' },
              { label: '封禁用户', value: 'BAN_USER' },
              { label: '解封用户', value: 'UNBAN_USER' },
              { label: '删除日记', value: 'DELETE_DIARY' },
              { label: '查看私密日记', value: 'VIEW_PRIVATE_DIARY' },
              { label: '重置密码', value: 'RESET_PASSWORD' },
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
        ) : records.length === 0 ? (
          <Empty description="暂无操作日志">
            <Typography.Text type="secondary">
              当前后端 /admin/logs 仍返回空数据，后端接入审计日志后这里会自动展示。
            </Typography.Text>
          </Empty>
        ) : (
          <Table
            rowKey={(record, index) => `${record.time || 't'}-${record.operator || 'o'}-${index}`}
            dataSource={records}
            columns={columns}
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
    </div>
  )
}

export default AdminLogsPage
