import { http, unwrapResponse } from '../lib/http'

export const authService = {
  login(payload) {
    return http.post('/auth/login', payload).then(unwrapResponse)
  },

  sendRegisterCode(payload) {
    return http.post('/auth/send-register-code', payload).then(unwrapResponse)
  },

  register(payload) {
    return http.post('/auth/register', payload).then(unwrapResponse)
  },

  forgotPassword(payload) {
    return http.post('/auth/forgot-password', payload).then(unwrapResponse)
  },

  resetPassword(payload) {
    return http.post('/auth/reset-password', payload).then(unwrapResponse)
  },

  logout() {
    return http.post('/auth/logout').then(unwrapResponse)
  },

  updateProfile(payload) {
    return http.put('/auth/profile', payload).then(unwrapResponse)
  },

  listSessions() {
    return http.get('/auth/sessions').then(unwrapResponse)
  },

  revokeSession(sessionId) {
    return http.delete(`/auth/sessions/${sessionId}`).then(unwrapResponse)
  },

  revokeAllSessions() {
    return http.delete('/auth/sessions').then(unwrapResponse)
  },
}
