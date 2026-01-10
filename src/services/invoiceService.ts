import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const storage = localStorage.getItem('auth-storage');
  if (storage) {
    const { state } = JSON.parse(storage);
    const token = state?.token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const invoiceService = {
  // Get all invoices for logged-in customer
  getInvoices: async (params?: { status?: string; page?: number; limit?: number }) => {
    const response = await api.get('/invoices', { params });
    return response.data;
  },

  // Get single invoice by ID
  getInvoiceById: async (invoiceId: string) => {
    const response = await api.get(`/invoices/${invoiceId}`);
    return response.data;
  },

  // Get invoice by order ID
  getInvoiceByOrderId: async (orderId: string) => {
    const response = await api.get(`/invoices/order/${orderId}`);
    return response.data;
  }
};
