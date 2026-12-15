import axios from 'axios'
import {
  clearAuth,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from './auth-storage'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api/v1'

let refreshPromise = null

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function createBusinessError(response) {
  const body = response?.data || {}
  const error = new Error(body?.message || '请求失败，请稍后重试')
  error.name = 'ApiBusinessError'
  error.response = response
  error.businessCode = body?.code
  return error
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

async function refreshToken(refreshTokenValue) {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}/auth/refresh`, { refreshToken: refreshTokenValue })
      .then((response) => {
        const next = response?.data?.data
        if (!next?.accessToken) {
          return null
        }
        setAuthTokens(
          next.accessToken,
          next.refreshToken || refreshTokenValue,
          next.role,
          next.nickname,
        )
        return next.accessToken
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config || {}
    const status = error?.response?.status
    const refreshTokenValue = getRefreshToken()
    const method = String(originalRequest?.method || '').toLowerCase()
    const isGetRequest = method === 'get'
    const isNetworkError = !error?.response
    const shouldRetryNetwork =
      isGetRequest && isNetworkError && !originalRequest?._networkRetry
    const shouldRetryGateway =
      isGetRequest &&
      [502, 503, 504].includes(Number(status)) &&
      !originalRequest?._gatewayRetry

    if (shouldRetryNetwork) {
      originalRequest._networkRetry = true
      await sleep(500)
      return http(originalRequest)
    }

    if (shouldRetryGateway) {
      originalRequest._gatewayRetry = true
      await sleep(500)
      return http(originalRequest)
    }

    if (status === 401 && !originalRequest._retry && refreshTokenValue) {
      originalRequest._retry = true
      const nextAccessToken = await refreshToken(refreshTokenValue)
      if (nextAccessToken) {
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`
        return http(originalRequest)
      }
    }

    if (status === 401) {
      clearAuth()
    }

    return Promise.reject(error)
  },
)

export function unwrapResponse(response) {
  const body = response?.data

  if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'code')) {
    if (Number(body.code) !== 200) {
      throw createBusinessError(response)
    }
    return body.data
  }

  return response?.data?.data
}
