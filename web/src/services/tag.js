import { http, unwrapResponse } from '../lib/http'

export const tagService = {
  list() {
    return http.get('/tags').then(unwrapResponse)
  },

  create(payload) {
    return http.post('/tags', payload).then(unwrapResponse)
  },

  update(id, payload) {
    return http.put(`/tags/${id}`, payload).then(unwrapResponse)
  },

  remove(id) {
    return http.delete(`/tags/${id}`).then(unwrapResponse)
  },
}
