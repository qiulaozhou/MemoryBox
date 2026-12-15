export function getErrorMessage(error, fallback = '请求失败，请稍后重试') {
  const status = Number(error?.response?.status || 0)

  if (error?.code === 'ECONNABORTED') {
    return '请求超时，请检查网络后重试'
  }

  if (!error?.response) {
    return '网络连接异常，请检查网络后重试'
  }

  const backendMessage =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    (typeof error?.message === 'string' && error.message.trim() ? error.message.trim() : '')

  if (backendMessage) {
    return backendMessage
  }

  if (status === 401) {
    return '登录状态已过期，请重新登录'
  }

  if (status === 403) {
    return '没有权限执行该操作'
  }

  if (status === 404) {
    return '请求的资源不存在或已被删除'
  }

  if (status === 429) {
    return '请求过于频繁，请稍后再试'
  }

  if (status >= 500) {
    return '服务器开小差了，请稍后重试'
  }

  return String(fallback || '请求失败，请稍后重试')
}
