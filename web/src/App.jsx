import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import AdminLayout from './components/layout/AdminLayout'
import MainLayout from './components/layout/MainLayout'
import PagePlaceholder from './components/shared/PagePlaceholder'
import AdminAiStatsPage from './pages/admin/AdminAiStatsPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminDiariesPage from './pages/admin/AdminDiariesPage'
import AdminLogsPage from './pages/admin/AdminLogsPage'
import AdminSystemSettingsPage from './pages/admin/AdminSystemSettingsPage'
import AdminTagsPage from './pages/admin/AdminTagsPage'
import AdminUserDetailPage from './pages/admin/AdminUserDetailPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AuthPage from './pages/auth/AuthPage'
import DiaryDetailPage from './pages/diary/DiaryDetailPage'
import DiaryEditorPage from './pages/diary/DiaryEditorPage'
import FavoritesPage from './pages/favorites/FavoritesPage'
import MemoriesPage from './pages/memories/MemoriesPage'
import ProfileEditPage from './pages/profile/ProfileEditPage'
import SearchPage from './pages/search/SearchPage'
import SettingsPage from './pages/settings/SettingsPage'
import StatsPage from './pages/stats/StatsPage'
import TagsPage from './pages/tags/TagsPage'
import TimelinePage from './pages/timeline/TimelinePage'
import TrashPage from './pages/trash/TrashPage'
import { clearAuth, getAuthSnapshot, isLoggedIn } from './lib/auth-storage'

const USER_NAV_ITEMS = [
  { key: 'timeline', label: '时间轴', icon: '🕮', path: '/timeline' },
  { key: 'write', label: '写日记', icon: '✍️', path: '/diary/new' },
  { key: 'search', label: '搜索', icon: '🔍', path: '/search' },
  { key: 'memories', label: '回忆提醒', icon: '🔂', path: '/memories' },
  { key: 'tags', label: '标签管理', icon: '🏷️', path: '/tags', section: '工具' },
  { key: 'favorites', label: '收藏夹', icon: '⭐', path: '/favorites' },
  { key: 'trash', label: '回收站', icon: '🗑️', path: '/trash' },
  { key: 'stats', label: '数据统计', icon: '📳', path: '/stats' },
  { key: 'settings', label: '设置', icon: '⚙️', path: '/settings', section: '账户' },
]

const ADMIN_ENTRY_NAV = {
  key: 'admin-entry',
  label: '管理后台',
  icon: '🛝',
  path: '/admin/dashboard',
  section: '管理',
}

const ADMIN_NAV_ITEMS = [
  { key: 'admin-dashboard', label: '数据概览', icon: '📳', path: '/admin/dashboard' },
  { key: 'admin-users', label: '用户列表', icon: '👃', path: '/admin/users', section: '用户管理' },
  { key: 'admin-bans', label: '封禁管理', icon: '🚫', path: '/admin/bans' },
  { key: 'admin-diaries', label: '日记管理', icon: '📉', path: '/admin/diaries', section: '内容管理' },
  { key: 'admin-tags', label: '标签管理', icon: '🏷️', path: '/admin/tags' },
  { key: 'admin-logs', label: '操作日志', icon: '📵', path: '/admin/logs', section: '系统' },
  { key: 'admin-ai-stats', label: 'AI调用统计', icon: '🤻', path: '/admin/ai-stats' },
  { key: 'admin-settings', label: '系统设置', icon: '⚙️', path: '/admin/settings' },
]

const ADMIN_ROUTE_MAP = {
  '/admin': {
    key: 'admin-dashboard',
    navKey: 'admin-dashboard',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '数据概览',
    subtitle: '管理后台 / 数据概览',
  },
  '/admin/dashboard': {
    key: 'admin-dashboard',
    navKey: 'admin-dashboard',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '数据概览',
    subtitle: '管理后台 / 数据概览',
  },
  '/admin/users': {
    key: 'admin-users',
    navKey: 'admin-users',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '用户列表',
    subtitle: '管理后台 / 用户管理 / 用户列表',
  },
  '/admin/bans': {
    key: 'admin-bans',
    navKey: 'admin-bans',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '封禁管理',
    subtitle: '管理后台 / 用户管理 / 封禁管理',
  },
  '/admin/diaries': {
    key: 'admin-diaries',
    navKey: 'admin-diaries',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '日记管理',
    subtitle: '管理后台 / 内容管理 / 日记管理',
  },
  '/admin/tags': {
    key: 'admin-tags',
    navKey: 'admin-tags',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '标签管理',
    subtitle: '管理后台 / 内容管理 / 标签管理',
  },
  '/admin/logs': {
    key: 'admin-logs',
    navKey: 'admin-logs',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '操作日志',
    subtitle: '管理后台 / 系统 / 操作日志',
  },
  '/admin/ai-stats': {
    key: 'admin-ai-stats',
    navKey: 'admin-ai-stats',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: 'AI调用统计',
    subtitle: '管理后台 / 系统 / AI调用统计',
  },
  '/admin/settings': {
    key: 'admin-settings',
    navKey: 'admin-settings',
    adminLayout: true,
    adminOnly: true,
    protected: true,
    title: '系统设置',
    subtitle: '管理后台 / 系统 / 系统设置',
  },
}

function getRoute(pathname) {
  if (pathname === '/login') {
    return { key: 'login', protected: false }
  }
  if (ADMIN_ROUTE_MAP[pathname]) {
    return ADMIN_ROUTE_MAP[pathname]
  }
  const adminUserDetailMatch = pathname.match(/^\/admin\/users\/(\d+)$/)
  if (adminUserDetailMatch) {
    const userId = Number(adminUserDetailMatch[1])
    return {
      key: 'admin-user-detail',
      navKey: 'admin-users',
      adminLayout: true,
      adminOnly: true,
      protected: true,
      params: { userId },
      title: '用户详情',
      subtitle: `管理后台 / 用户管理 / 用户详情 #${userId}`,
    }
  }
  if (pathname === '/timeline') {
    return { key: 'timeline', navKey: 'timeline', protected: true }
  }
  if (pathname === '/diary/new') {
    return { key: 'write-new', navKey: 'write', protected: true }
  }
  const editMatch = pathname.match(/^\/diary\/(\d+)\/edit$/)
  if (editMatch) {
    return {
      key: 'write-edit',
      navKey: 'write',
      protected: true,
      params: { diaryId: Number(editMatch[1]) },
    }
  }
  const detailMatch = pathname.match(/^\/diary\/(\d+)$/)
  if (detailMatch) {
    return {
      key: 'diary-detail',
      navKey: 'timeline',
      protected: true,
      params: { diaryId: Number(detailMatch[1]) },
    }
  }
  if (pathname === '/search') {
    return { key: 'search', navKey: 'search', protected: true }
  }
  if (pathname === '/memories') {
    return { key: 'memories', navKey: 'memories', protected: true }
  }
  if (pathname === '/tags') {
    return { key: 'tags', navKey: 'tags', protected: true }
  }
  if (pathname === '/stats') {
    return { key: 'stats', navKey: 'stats', protected: true }
  }
  if (pathname === '/favorites') {
    return { key: 'favorites', navKey: 'favorites', protected: true }
  }
  if (pathname === '/trash') {
    return { key: 'trash', navKey: 'trash', protected: true }
  }
  if (pathname === '/settings') {
    return { key: 'settings', navKey: 'settings', protected: true }
  }
  if (pathname === '/profile/edit') {
    return { key: 'profile-edit', navKey: 'settings', protected: true }
  }
  return null
}

function App() {
  const [pathname, setPathname] = useState(window.location.pathname)
  const [authed, setAuthed] = useState(isLoggedIn())
  const [authSnapshot, setAuthSnapshot] = useState(getAuthSnapshot())

  const role = useMemo(
    () => String(authSnapshot?.role || 'USER').toUpperCase(),
    [authSnapshot?.role],
  )
  const isAdmin = role === 'ADMIN'

  const userNavItems = useMemo(
    () => (isAdmin ? [...USER_NAV_ITEMS, ADMIN_ENTRY_NAV] : USER_NAV_ITEMS),
    [isAdmin],
  )

  const navigate = useCallback((path, options = {}) => {
    const { replace = false } = options
    const method = replace ? 'replaceState' : 'pushState'
    if (window.location.pathname === path) {
      return
    }
    window.history[method]({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [])

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const syncAuth = () => {
      setAuthed(isLoggedIn())
      setAuthSnapshot(getAuthSnapshot())
    }
    window.addEventListener('mb-auth-changed', syncAuth)
    return () => window.removeEventListener('mb-auth-changed', syncAuth)
  }, [])

  const route = useMemo(() => getRoute(pathname), [pathname])

  useEffect(() => {
    if (!route) {
      navigate(authed ? '/timeline' : '/login', { replace: true })
      return
    }
    if (!authed && route.protected) {
      navigate('/login', { replace: true })
      return
    }
    if (authed && route.adminOnly && !isAdmin) {
      navigate('/timeline', { replace: true })
      return
    }
    if (authed && pathname === '/login') {
      navigate('/timeline', { replace: true })
      return
    }
    if (authed && pathname === '/admin') {
      navigate('/admin/dashboard', { replace: true })
    }
  }, [authed, isAdmin, navigate, pathname, route])

  const handleAuthed = useCallback(() => {
    setAuthed(true)
    setAuthSnapshot(getAuthSnapshot())
    navigate('/timeline', { replace: true })
  }, [navigate])

  const handleLogout = useCallback(() => {
    clearAuth()
    setAuthed(false)
    setAuthSnapshot(getAuthSnapshot())
    navigate('/login', { replace: true })
  }, [navigate])

  const refreshAuthSnapshot = useCallback(() => {
    setAuthSnapshot(getAuthSnapshot())
  }, [])

  const renderProtectedPage = () => {
    if (!route) {
      return null
    }
    if (route.key === 'timeline') {
      return <TimelinePage onNavigate={navigate} />
    }
    if (route.key === 'write-new') {
      return <DiaryEditorPage onNavigate={navigate} />
    }
    if (route.key === 'write-edit') {
      return <DiaryEditorPage diaryId={route?.params?.diaryId} onNavigate={navigate} />
    }
    if (route.key === 'diary-detail') {
      return <DiaryDetailPage diaryId={route?.params?.diaryId} onNavigate={navigate} />
    }
    if (route.key === 'search') {
      return <SearchPage onNavigate={navigate} />
    }
    if (route.key === 'memories') {
      return <MemoriesPage onNavigate={navigate} />
    }
    if (route.key === 'tags') {
      return <TagsPage />
    }
    if (route.key === 'stats') {
      return <StatsPage onNavigate={navigate} />
    }
    if (route.key === 'favorites') {
      return <FavoritesPage onNavigate={navigate} />
    }
    if (route.key === 'trash') {
      return <TrashPage onNavigate={navigate} />
    }
    if (route.key === 'settings') {
      return <SettingsPage onLogout={handleLogout} onNavigate={navigate} />
    }
    if (route.key === 'profile-edit') {
      return <ProfileEditPage onNavigate={navigate} onProfileUpdated={refreshAuthSnapshot} />
    }
    if (route.key === 'admin-dashboard') {
      return <AdminDashboardPage />
    }
    if (route.key === 'admin-users') {
      return <AdminUsersPage onNavigate={navigate} />
    }
    if (route.key === 'admin-bans') {
      return <AdminUsersPage defaultStatus={0} onNavigate={navigate} />
    }
    if (route.key === 'admin-user-detail') {
      return <AdminUserDetailPage userId={route?.params?.userId} onNavigate={navigate} />
    }
    if (route.key === 'admin-diaries') {
      return <AdminDiariesPage />
    }
    if (route.key === 'admin-tags') {
      return <AdminTagsPage />
    }
    if (route.key === 'admin-logs') {
      return <AdminLogsPage />
    }
    if (route.key === 'admin-ai-stats') {
      return <AdminAiStatsPage />
    }
    if (route.key === 'admin-settings') {
      return <AdminSystemSettingsPage />
    }
    return <PagePlaceholder title='开发中' description='该页面正在实现中。' />
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#c4872a',
          borderRadius: 10,
          colorBgBase: '#faf7f2',
          colorTextBase: '#2d241d',
          fontFamily:
            '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif',
        },
      }}
    >
      <AntdApp>
        {route?.key === 'login' ? (
          <AuthPage onSuccess={handleAuthed} />
        ) : route?.adminLayout ? (
          <AdminLayout
            navItems={ADMIN_NAV_ITEMS}
            activeKey={route?.navKey || route?.key}
            onNavigate={navigate}
            onBackToUser={() => navigate('/timeline')}
            authSnapshot={authSnapshot}
            onLogout={handleLogout}
            pageTitle={route?.title || '管理后台'}
            pageSubtitle={route?.subtitle || '管理后台'}
          >
            {renderProtectedPage()}
          </AdminLayout>
        ) : (
          <MainLayout
            navItems={userNavItems}
            activeKey={route?.navKey || route?.key}
            onNavigate={navigate}
            authSnapshot={authSnapshot}
            onLogout={handleLogout}
          >
            {renderProtectedPage()}
          </MainLayout>
        )}
      </AntdApp>
    </ConfigProvider>
  )
}

export default App