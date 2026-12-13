import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cip-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function friendlyError(err) {
  if (!err.response) return 'Network error. Please check your connection and that the backend is running.'
  const status = err.response.status
  const detail = err.response.data?.detail
  const msg = Array.isArray(detail) ? detail.map((d) => d.msg).join('. ') : (typeof detail === 'string' ? detail : null)
  if (msg) return msg
  if (status === 400) return 'Invalid request. Please check your input.'
  if (status === 401) return 'Invalid email or password.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 404) return 'Resource not found.'
  if (status === 422) return 'Validation failed. Please check the highlighted fields.'
  if (status === 500) return 'Server error. Please try again later.'
  return 'Something went wrong. Please try again.'
}

export default api
