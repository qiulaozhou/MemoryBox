import { http, unwrapResponse } from '../lib/http'

export const adminService = {
  getOverview() {
    return http.get('/admin/stats/overview').then(unwrapResponse)
  },

  getUsers(params = {}) {
    return http.get('/admin/users', { params }).then(unwrapResponse)
  },

  getUserById(id) {
    return http.get(`/admin/users/${id}`).then(unwrapResponse)
  },

  banUser(id) {
    return http.post(`/admin/users/${id}/ban`).then(unwrapResponse)
  },

  unbanUser(id) {
    return http.post(`/admin/users/${id}/unban`).then(unwrapResponse)
  },

  resetPassword(id) {
    return http.post(`/admin/users/${id}/reset-password`).then(unwrapResponse)
  },

  getDiaries(params = {}) {
    return http.get('/admin/diaries', { params }).then(unwrapResponse)
  },

  getDiaryById(id) {
    return http.get(`/admin/diaries/${id}`).then(unwrapResponse)
  },

  deleteDiary(id) {
    return http.delete(`/admin/diaries/${id}`).then(unwrapResponse)
  },

  getTags(params = {}) {
    return http.get('/admin/tags', { params }).then(unwrapResponse)
  },

  createTag(payload) {
    return http.post('/admin/tags', payload).then(unwrapResponse)
  },

  updateTag(id, payload) {
    return http.put(`/admin/tags/${id}`, payload).then(unwrapResponse)
  },

  deleteTag(id) {
    return http.delete(`/admin/tags/${id}`).then(unwrapResponse)
  },

  getAiStats(period = 'month') {
    return http.get('/admin/ai/stats', { params: { period } }).then(unwrapResponse)
  },

  getLogs(params = {}) {
    return http.get('/admin/logs', { params }).then(unwrapResponse)
  },

  getSystemSettings() {
    return http.get('/admin/system/settings').then(unwrapResponse)
  },

  updateSystemSettings(payload) {
    return http.put('/admin/system/settings', payload).then(unwrapResponse)
  },
}
