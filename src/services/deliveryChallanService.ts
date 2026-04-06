import api from './api';
import { DeliveryChallan } from '../types/deliveryChallan';

export const deliveryChallanService = {
  getChallanByOrder: async (orderId: string): Promise<DeliveryChallan> => {
    const res = await api.get(`/orders/${orderId}/challan`);
    return res.data.data;
  },

  getChallanById: async (id: string): Promise<DeliveryChallan> => {
    const res = await api.get(`/challans/${id}`);
    return res.data.data;
  },

  getChallanByNumber: async (challanNumber: string): Promise<DeliveryChallan> => {
    const res = await api.get(`/challans/number/${challanNumber}`);
    return res.data.data;
  },

  getAllChallans: async (params?: {
    page?: number; limit?: number; status?: string;
    challanType?: string; startDate?: string; endDate?: string;
  }): Promise<{ data: DeliveryChallan[]; total: number }> => {
    const res = await api.get('/challans', { params });
    return { data: res.data.data, total: res.data.total };
  },

  cancelChallan: async (id: string, reason?: string): Promise<DeliveryChallan> => {
    const res = await api.patch(`/challans/${id}/cancel`, { reason });
    return res.data.data;
  }
};
