import axios from 'axios'
import { useAuthStore, getCognitoToken } from '@/stores/authStore'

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

api.interceptors.request.use(async (config) => {
  const token = await getCognitoToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      if (!url.includes('/auth/login') && !url.includes('/auth/me') && !url.includes('/auth/change-password')) {
        useAuthStore.getState().logout()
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