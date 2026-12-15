const TOKEN_KEY = 'token'
const REFRESH_TOKEN_KEY = 'refreshToken'
const ROLE_KEY = 'role'
const NICKNAME_KEY = 'nickname'

function emitAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mb-auth-changed'))
  }
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getRole() {
  return localStorage.getItem(ROLE_KEY) || 'USER'
}

export function getNickname() {
  return localStorage.getItem(NICKNAME_KEY) || '用户'
}

export function isLoggedIn() {
  return Boolean(getAccessToken())
}

export function setAuthTokens(accessToken, refreshToken, role, nickname) {
  if (accessToken) {
    localStorage.setItem(TOKEN_KEY, accessToken)
  }
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
  if (role) {
    localStorage.setItem(ROLE_KEY, role)
  } else if (!localStorage.getItem(ROLE_KEY)) {
    localStorage.setItem(ROLE_KEY, 'USER')
  }
  if (nickname) {
    localStorage.setItem(NICKNAME_KEY, nickname)
  }
  emitAuthChanged()
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  localStorage.removeItem(NICKNAME_KEY)
  emitAuthChanged()
}

export function setNickname(nickname) {
  if (nickname && String(nickname).trim()) {
    localStorage.setItem(NICKNAME_KEY, String(nickname).trim())
    emitAuthChanged()
  }
}

export function getAuthSnapshot() {
  return {
    token: getAccessToken(),
    refreshToken: getRefreshToken(),
    role: getRole(),
    nickname: getNickname(),
  }
}
