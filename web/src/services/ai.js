import { http, unwrapResponse } from '../lib/http'

export const aiService = {
  emotion(content) {
    return http.post('/ai/emotion', { content }).then(unwrapResponse)
  },

  polish(content, style, level) {
    return http.post('/ai/polish', { content, style, level }).then(unwrapResponse)
  },

  tagSuggest(content, existingTags = []) {
    return http
      .post('/ai/tag-suggest', { content, existingTags })
      .then(unwrapResponse)
  },

  summary(periodType, periodKey, forceRegenerate = false) {
    return http
      .post('/ai/summary', { periodType, periodKey, forceRegenerate })
      .then(unwrapResponse)
  },

  chat(message, history = []) {
    return http.post('/ai/chat', { message, history }).then(unwrapResponse)
  },

  diaryInsight(content, existingTags = []) {
    return http
      .post('/ai/diary-insight', { content, existingTags })
      .then(unwrapResponse)
  },

  ragStatus() {
    return http.get('/ai/rag/status').then(unwrapResponse)
  },

  ragRebuild() {
    return http.post('/ai/rag/rebuild').then(unwrapResponse)
  },
}
