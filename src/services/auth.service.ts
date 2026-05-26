import api from './api'

export const authService = {
  login: (credentials: { email: string; password: string; loginType?: string }) =>
    api.post('/auth/login', credentials),
  
  logout: () => api.post('/auth/logout'),
  
  refreshToken: () => api.post('/auth/refresh-token'),
  
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email })
}