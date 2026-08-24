import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'

// Environment-based API URL configuration
const getBaseURL = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return '/api/v1';
}

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000
})

api.interceptors.request.use((config) => {
  // Try Zustand store first, fall back to localStorage
  let token = useAuthStore.getState().token
  if (!token) {
    token = sessionStorage.getItem('authToken') || localStorage.getItem('authToken')
  }
  console.log('API Request:', config.method?.toUpperCase(), config.url, 'Token:', token ? `Present (${token.substring(0, 15)}...)` : 'MISSING')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.config.url, 'Status:', response.status)
    return response
  },
  async (error) => {
    console.error('API Error:', error.config?.url, 'Status:', error.response?.status, 'Message:', error.message)
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      // Don't auto-logout for login or /auth/me calls — /auth/me can fail
      // if the token was just set and hasn't propagated yet
      if (!url.includes('/auth/login') && !url.includes('/auth/me') && !url.includes('/auth/change-password')) {
        useAuthStore.getState().logout()
        window.location.href = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
      }
    }
    return Promise.reject(error)
  }
)

// Excel bulk upload
export const uploadProductsExcel = (file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/products/excel-upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000
  })
}

export const downloadProductTemplate = () =>
  api.get('/products/excel-template', { responseType: 'blob' })

export default api