import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'

// Environment-based API URL configuration
const getBaseURL = () => {
  // Use environment variable if available (this will be set based on mode)
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // Fallback logic
  if (import.meta.env.DEV) {
    // In development mode, use proxy
    return '/api/v1';
  }
  
  // Production fallback
  return 'https://tradenxt-server.azurewebsites.net/api/v1';
}

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  console.log('API Request:', config.method?.toUpperCase(), config.url, 'Token:', token ? 'Present' : 'Missing')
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
      // Don't auto-logout if the 401 came from the login endpoint itself
      if (!error.config?.url?.includes('/auth/login')) {
        useAuthStore.getState().logout()
        window.location.href = '/login'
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