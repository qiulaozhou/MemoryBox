import { getAccessToken } from '../lib/auth-storage'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api/v1'
const EXPORT_TIMEOUT_MS = 20000

function getFilename(disposition, fallback) {
  if (!disposition) return fallback

  const utf8Matched = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Matched?.[1]) {
    try {
      return decodeURIComponent(utf8Matched[1])
    } catch {
      return utf8Matched[1]
    }
  }

  const normalMatched = disposition.match(/filename="?([^";]+)"?/i)
  return normalMatched?.[1] || fallback
}

async function downloadFile(type, params = {}) {
  const token = getAccessToken()
  if (!token) {
    throw new Error('登录已失效，请重新登录后再试')
  }

  const controller = new AbortController()
  const timeoutTimer = setTimeout(() => {
    controller.abort()
  }, EXPORT_TIMEOUT_MS)

  const query = new URLSearchParams()
  if (params.startDate) {
    query.append('startDate', params.startDate)
  }
  if (params.endDate) {
    query.append('endDate', params.endDate)
  }

  const url = `${API_BASE_URL}/export/${type}${query.toString() ? `?${query}` : ''}`
  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('导出超时，请稍后重试')
    }
    throw new Error('导出失败，请检查网络后重试')
  } finally {
    clearTimeout(timeoutTimer)
  }

  if (!response.ok) {
    let serverMessage = ''
    try {
      const body = await response.clone().json()
      serverMessage = body?.message || body?.error || ''
    } catch {
      serverMessage = ''
    }

    if (response.status === 401) {
      throw new Error('登录状态已过期，请重新登录后导出')
    }
    if (response.status === 403) {
      throw new Error('没有导出权限')
    }
    throw new Error(serverMessage || `导出失败 (${response.status})`)
  }

  const blob = await response.blob()
  const fallback = type === 'pdf' ? 'memory-box-diaries.pdf' : 'memory-box-diaries.txt'
  const filename = getFilename(response.headers.get('content-disposition'), fallback)

  const blobUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(blobUrl)
}

export const exportService = {
  downloadTxt(params) {
    return downloadFile('txt', params)
  },

  downloadPdf(params) {
    return downloadFile('pdf', params)
  },
}
