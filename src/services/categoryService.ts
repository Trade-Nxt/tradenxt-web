import api from './api'

export const categoryService = {
  getAll: async (params?: { page?: number; limit?: number; search?: string; level1?: string; level2?: string; level3?: string }) => {
    const response = await api.get('/categories', { params })
    return response.data
  },

  getById: async (id: string) => {
    const response = await api.get(`/categories/${id}`)
    return response.data
  },

  getLevel1: async () => {
    const response = await api.get('/categories/level1')
    return response.data
  },

  getLevel2: async (level1: string) => {
    const response = await api.get(`/categories/level2/${encodeURIComponent(level1)}`)
    return response.data
  },

  getLevel3: async (level1: string, level2: string) => {
    const response = await api.get(`/categories/level3/${encodeURIComponent(level1)}/${encodeURIComponent(level2)}`)
    return response.data
  },

  getHierarchy: async () => {
    const response = await api.get('/categories/hierarchy')
    return response.data
  }
}
