import axios from 'axios';

const getApiUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
  if (import.meta.env.DEV) return '/api/v1';
  return 'https://tradenxt-server.azurewebsites.net/api/v1';
};

const api = axios.create({ baseURL: getApiUrl(), headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const storage = localStorage.getItem('auth-storage');
  if (storage) {
    const { state } = JSON.parse(storage);
    if (state?.token) config.headers.Authorization = `Bearer ${state.token}`;
  }
  return config;
});

export const hsnService = {
  lookupHSN: async (code: string) => {
    const res = await api.get(`/hsn/lookup`, { params: { code } });
    return res.data;
  },
  searchHSN: async (q: string) => {
    const res = await api.get(`/hsn/search`, { params: { q } });
    return res.data;
  },
  getAllHSN: async (params?: Record<string, any>) => {
    const res = await api.get('/hsn', { params });
    return res.data;
  },
  createHSN: async (data: { hsnCode: string; description: string; gstRate: number; category?: string }) => {
    const res = await api.post('/hsn', data);
    return res.data;
  },
  updateHSN: async (id: string, data: Record<string, any>) => {
    const res = await api.patch(`/hsn/${id}`, data);
    return res.data;
  },
};
