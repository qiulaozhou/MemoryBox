import { http, unwrapResponse } from '../lib/http'

export const statsService = {
  getOverview() {
    return http.get('/stats/overview').then(unwrapResponse)
  },

  getInsights() {
    return http.get('/stats/insights').then(unwrapResponse)
  },
}
