import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tag,
} from 'antd'
import { getErrorMessage } from '../../lib/error'
import { adminService } from '../../services/admin'

function AdminUsersPage({ defaultStatus = null, onNavigate }) {
  const { message } = App.useApp()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionId, setActionId] = useState(0)
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState(defaultStatus === null ? '' : defaultStatus)
  const [role, setRole] = useState('')

  const load = useCallback(
    async ({
      nextPage = 1,
      nextSize = 20,
      nextKeyword = '',
      nextStatus = '',
      nextRole = '',
    } = {}) => {
      setLoading(true)
      try {
        const data = await adminService.getUsers({
          page: nextPage,
          size: nextSize,
          keyword: nextKeyword || undefined,
          status: nextStatus === '' || nextStatus === null ? undefined : nextStatus,
          role: nextRole || undefined,
        })
        setRecords(Array.isArray(data?.records) ? data.records : [])
        setPage(data?.current || nextPage)
        setSize(data?.size || nextSize)
        setTotal(data?.total || 0)
        setLoadError('')
      } catch (error) {
        const nextError = getErrorMessage(error, '加载用户列表失败')
        setLoadError(nextError)
        message.error(nextError)
      } finally {
        setLoading(false)
      }
    },
    [message],
  )

  const runWithCurrentFilters = useCallback(
    (nextPage = 1, nextSize = size) =>
      load({
        nextPage,
        nextSize,
        nextKeyword: keyword.trim(),
        nextStatus: status,
        nextRole: role,
      }),
    [keyword, status, role, size, load],
  )

  useEffect(() => {
    const nextStatus = defaultStatus === null ? '' : defaultStatus
    setKeyword('')
    setRole('')
    setStatus(nextStatus)
    load({
      nextPage: 1,
      nextSize: size,
      nextKeyword: '',
      nextStatus,
      nextRole: '',
    })
  }, [defaultStatus, load, size])

  const doAction = useCallback(
    async (id, action) => {
      setActionId(id)
      try {
        if (action === 'ban') {
          await adminService.banUser(id)
          message.success('用户已封禁')
        } else if (action === 'unban') {
          await adminService.unbanUser(id)
          message.success('用户已解封')
        } else {
          const data = await adminService.resetPassword(id)
          Modal.info({
            title: '临时密码',
            content: `用户 ${id} 的临时密码：${data?.temporaryPassword || '-'}`,
          })
        }
        await runWithCurrentFilters(page, size)
      } catch (error) {
        message.error(getErrorMessage(error, '操作失败'))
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
        width: 72,
      },
      {
        title: '昵称',
        dataIndex: 'nickname',
        width: 130,
        render: (value) => value || '-',
      },
      {
        title: '邮箱 / 手机',
        key: 'account',
        render: (_, record) => record.email || record.phone || '-',
      },
      {
        title: '角色',
        dataIndex: 'role',
        width: 100,
        render: (value) => (
          <Tag color={value === 'ADMIN' ? 'gold' : 'default'}>{value || 'USER'}</Tag>
        ),
      },
      {
        title: '状态',
        dataIndex: 'status',
        width: 90,
        render: (value) =>
          value === 1 ? <Tag color="green">正常</Tag> : <Tag color="red">已封禁</Tag>,
      },
      {
        title: '注册时间',
        dataIndex: 'createdAt',
        width: 170,
        render: (value) => (value ? new Date(value).toLocaleString('zh-CN') : '-'),
      },
      {
        title: '操作',
        key: 'actions',
        width: 320,
        render: (_, record) => (
          <Space wrap>
            <Button
              size="small"
              onClick={() => onNavigate?.(`/admin/users/${record.id}`)}
            >
              详情
            </Button>
            {record.status === 1 ? (
              <Popconfirm
                title="封禁用户"
                description="确认封禁该用户？"
                onConfirm={() => doAction(record.id, 'ban')}
              >
                <Button size="small" danger loading={actionId === record.id}>
                  封禁
                </Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="解封用户"
                description="确认解封该用户？"
                onConfirm={() => doAction(record.id, 'unban')}
              >
                <Button size="small" type="primary" loading={actionId === record.id}>
                  解封
                </Button>
              </Popconfirm>
            )}
            <Button
              size="small"
              onClick={() => doAction(record.id, 'reset')}
              loading={actionId === record.id}
            >
              重置密码
            </Button>
          </Space>
        ),
      },
    ],
    [actionId, doAction, onNavigate],
  )

  return (
    <div className="mb-admin-page">
      <Card
        className="mb-card mb-card-flex"
        title={defaultStatus === 0 ? '封禁用户列表' : '用户列表'}
        extra={<Button onClick={() => runWithCurrentFilters(page, size)}>刷新</Button>}
      >
        <Space wrap style={{ marginBottom: 12 }}>
          <Input.Search
            allowClear
            placeholder="搜索昵称/邮箱/手机号"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onSearch={() => runWithCurrentFilters(1, size)}
            style={{ width: 260 }}
          />
          <Select
            value={status}
            style={{ width: 120 }}
            onChange={setStatus}
            options={[
              { label: '全部状态', value: '' },
              { label: '正常', value: 1 },
              { label: '已封禁', value: 0 },
            ]}
            disabled={defaultStatus !== null}
          />
          <Select
            value={role}
            style={{ width: 120 }}
            onChange={setRole}
            options={[
              { label: '全部角色', value: '' },
              { label: 'USER', value: 'USER' },
              { label: 'ADMIN', value: 'ADMIN' },
            ]}
          />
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
    </div>
  )
}

export default AdminUsersPage
