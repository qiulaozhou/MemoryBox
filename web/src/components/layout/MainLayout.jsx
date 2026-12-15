import { Button, Tag } from 'antd'

function MainLayout({
  navItems,
  activeKey,
  onNavigate,
  authSnapshot,
  onLogout,
  children,
}) {
  return (
    <div className="mb-layout">
      <aside className="mb-sidebar">
        <div className="mb-brand">
          <div className="mb-brand-title">记忆盒子</div>
          <div className="mb-brand-sub">MEMORY BOX</div>
        </div>

        <nav className="mb-nav">
          {navItems.map((item, index) => {
            const prevItem = navItems[index - 1]
            const showSection =
              Boolean(item.section) && item.section !== prevItem?.section
            return (
              <div key={item.key}>
                {showSection ? (
                  <div className="mb-nav-section">{item.section}</div>
                ) : null}
                <button
                  type="button"
                  className={`mb-nav-item ${activeKey === item.key ? 'is-active' : ''}`}
                  onClick={() => onNavigate(item.path)}
                >
                  <span className="mb-nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              </div>
            )
          })}
        </nav>

        <div className="mb-sidebar-footer">
          <div className="mb-user-card">
            <div className="mb-user-avatar">👤</div>
            <div>
              <div className="mb-user-name">{authSnapshot?.nickname || '用户'}</div>
              <div className="mb-user-role">
                {authSnapshot?.role === 'ADMIN' ? (
                  <Tag color="gold">ADMIN</Tag>
                ) : (
                  <span>普通用户</span>
                )}
              </div>
            </div>
          </div>
          <Button block onClick={onLogout}>
            退出登录
          </Button>
        </div>
      </aside>

      <main className="mb-main">{children}</main>
    </div>
  )
}

export default MainLayout
