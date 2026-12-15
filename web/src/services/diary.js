import { http, unwrapResponse } from '../lib/http'

export const diaryService = {
  create(payload) {
    return http.post('/diaries', payload).then(unwrapResponse)
  },

  getById(id) {
    return http.get(`/diaries/${id}`).then(unwrapResponse)
  },

  update(id, payload) {
    return http.put(`/diaries/${id}`, payload).then(unwrapResponse)
  },

  remove(id) {
    return http.delete(`/diaries/${id}`).then(unwrapResponse)
  },

  toggleFavorite(id) {
    return http.post(`/diaries/${id}/favorite`).then(unwrapResponse)
  },

  getTimeline(params = {}) {
    return http.get('/diaries/timeline', { params }).then(unwrapResponse)
  },

  getOnThisDay(month, day) {
    return http.get('/diaries/on-this-day', { params: { month, day } }).then(unwrapResponse)
  },

  getOnThisDayReminderStatus() {
    return http.get('/diaries/on-this-day/reminder-status').then(unwrapResponse)
  },

  getOnThisDayReminderRecords(params = {}) {
    return http.get('/diaries/on-this-day/reminders', { params }).then(unwrapResponse)
  },

  getTrash(params = {}) {
    return http.get('/diaries/trash', { params }).then(unwrapResponse)
  },

  getFavorites(params = {}) {
    return http.get('/diaries/favorites', { params }).then(unwrapResponse)
  },

  restore(id) {
    return http.post(`/diaries/${id}/restore`).then(unwrapResponse)
  },

  permanentlyDelete(id) {
    return http.delete(`/diaries/${id}/permanent`).then(unwrapResponse)
  },
}
