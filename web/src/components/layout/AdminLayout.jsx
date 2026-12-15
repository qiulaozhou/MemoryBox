import { Button, Tag } from 'antd'

function AdminLayout({
  navItems,
  activeKey,
  onNavigate,
  onBackToUser,
  onLogout,
  authSnapshot,
  pageTitle,
  pageSubtitle,
  children,
}) {
  return (
    <div className="mb-admin-layout">
      <aside className="mb-admin-sidebar">
        <div className="mb-admin-brand">
          <div className="mb-admin-brand-title">记忆盒子</div>
          <div className="mb-admin-brand-sub">ADMIN CONSOLE</div>
        </div>

        <nav className="mb-admin-nav">
          {navItems.map((item, index) => {
            const prevItem = navItems[index - 1]
            const showSection =
              Boolean(item.section) && item.section !== prevItem?.section
            return (
              <div key={item.key}>
                {showSection ? (
                  <div className="mb-admin-nav-section">{item.section}</div>
                ) : null}
                <button
                  type="button"
                  className={`mb-admin-nav-item ${activeKey === item.key ? 'is-active' : ''}`}
                  onClick={() => onNavigate(item.path)}
                >
                  <span className="mb-admin-nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              </div>
            )
          })}
        </nav>

        <div className="mb-admin-sidebar-footer">
          <div className="mb-admin-identity">
            <div className="mb-admin-name">{authSnapshot?.nickname || '管理员'}</div>
            <Tag color="gold">ADMIN</Tag>
          </div>
          <Button block onClick={onBackToUser}>
            返回我的日记
          </Button>
          <Button block danger onClick={onLogout}>
            退出登录
          </Button>
        </div>
      </aside>

      <main className="mb-admin-main">
        <div className="mb-admin-topbar">
          <div>
            <div className="mb-admin-topbar-title">{pageTitle}</div>
            <div className="mb-admin-topbar-sub">{pageSubtitle}</div>
          </div>
        </div>
        <div className="mb-admin-content">{children}</div>
      </main>
    </div>
  )
}

export default AdminLayout
