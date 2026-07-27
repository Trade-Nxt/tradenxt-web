import api from '@/services/api';

export const paymentService = {
  getPaymentByInvoice: async (invoiceId: string) => {
    const r = await api.get(`/payments/my-payments/by-invoice/${invoiceId}`);
    return r.data;
  },

  getPaymentById: async (id: string) => {
    const r = await api.get(`/payments/my-payments/${id}`);
    return r.data;
  },

  pay: async (id: string) => {
    const r = await api.post(`/payments/my-payments/${id}/pay`);
    return r.data;
  },
};
