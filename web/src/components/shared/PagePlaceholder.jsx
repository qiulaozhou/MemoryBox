import { Card, Typography } from 'antd'

function PagePlaceholder({ title, description }) {
  return (
    <div className="mb-page">
      <Card className="mb-card">
        <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 8 }}>
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">{description}</Typography.Text>
      </Card>
    </div>
  )
}

export default PagePlaceholder
