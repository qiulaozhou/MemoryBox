import { http, unwrapResponse } from '../lib/http'

function buildSearchQuery(params = {}) {
  const query = new URLSearchParams()
  const append = (key, value) => {
    if (value === undefined || value === null || value === '') {
      return
    }
    query.append(key, String(value))
  }

  append('keyword', params.keyword)
  append('mood', params.mood)
  append('startDate', params.startDate)
  append('endDate', params.endDate)
  append('page', params.page ?? 1)
  append('size', params.size ?? 20)

  if (Array.isArray(params.tagIds)) {
    params.tagIds.forEach((id) => append('tagIds', id))
  }

  return query.toString()
}

export const searchService = {
  search(params) {
    const query = buildSearchQuery(params)
    const path = query ? `/search?${query}` : '/search'
    return http.get(path).then(unwrapResponse)
  },
}
