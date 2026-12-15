import { Card, Typography } from 'antd'

function AdminPlaceholderPage({ title, description }) {
  return (
    <div className="mb-admin-page">
      <Card className="mb-card" title={title}>
        <Typography.Paragraph style={{ marginBottom: 8 }}>
          {description || '页面开发中'}
        </Typography.Paragraph>
        <Typography.Text type="secondary">
          当前先完成路由与导航，后续再对接 `/api/v1/admin/**` 系列接口。
        </Typography.Text>
      </Card>
    </div>
  )
}

export default AdminPlaceholderPage
