import { http, unwrapResponse } from '../lib/http'

export const userService = {
  getProfile() {
    return http.get('/user/profile').then(unwrapResponse)
  },

  getSettings() {
    return http.get('/user/settings').then(unwrapResponse)
  },

  updateSettings(payload) {
    return http.put('/user/settings', payload).then(unwrapResponse)
  },
}
