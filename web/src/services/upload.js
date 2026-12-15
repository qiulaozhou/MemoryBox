import { http, unwrapResponse } from '../lib/http'

export const uploadService = {
  uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    return http
      .post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrapResponse)
  },
}
