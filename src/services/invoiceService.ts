import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1';

const getAuthHeader = () => {
  const storage = localStorage.getItem('auth-storage');
  const token = storage ? JSON.parse(storage).state?.token : '';
  return { Authorization: `Bearer ${token}` };
};

export const invoiceService = {
  // Get all invoices for logged-in customer
  getInvoices: async (params?: { status?: string; page?: number; limit?: number }) => {
    const storage = localStorage.getItem('auth-storage');
    const customerId = storage ? JSON.parse(storage).state?.user?.customerId : '';
    
    const response = await axios.get(`${API_URL}/invoices/customer/${customerId}`, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  },

  // Get single invoice by ID
  getInvoiceById: async (invoiceId: string) => {
    const response = await axios.get(`${API_URL}/invoices/${invoiceId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get invoice by order ID
  getInvoiceByOrderId: async (orderId: string) => {
    const response = await axios.get(`${API_URL}/invoices/order/${orderId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
