import api from './api';

export interface Address {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface Branch {
  _id: string;
  branchName: string;
  branchCode: string;
  gstin?: string;
  gstStateCode?: string;
  gstTradeName?: string;
  billToAddress?: Address;
  shipToAddress?: Address;
  contactDetails: { email: string; phone: string; primaryContact?: string };
  addresses?: { billing?: { city: string; state: string } };
  isActive: boolean;
  createdAt: string;
}

const getApiUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
  return '/api/v1';
};

const API_URL = getApiUrl();

export const branchService = {
  getBranches: async (customerId: string, params?: { page?: number; limit?: number; search?: string }) => {
    const endpoint = customerId
      ? `/customers/${customerId}/branches`
      : `/branches`;
    const response = await api.get(endpoint, { params });
    return response.data;
  },

  getBranchById: async (branchId: string) => {
    const response = await api.get(`/branches/${branchId}`);
    return response.data;
  },

  createBranch: async (customerId: string, branchData: any) => {
    const endpoint = customerId
      ? `/customers/${customerId}/branches`
      : `/branches`;
    const response = await api.post(endpoint, branchData);
    return response.data;
  },

  updateBranch: async (branchId: string, branchData: any) => {
    const response = await api.patch(`/branches/${branchId}`, branchData);
    return response.data;
  },

  deleteBranch: async (branchId: string) => {
    const response = await api.delete(`/branches/${branchId}`);
    return response.data;
  },

  getBranchUsers: async (branchId: string) => {
    const response = await api.get(`/branches/${branchId}/users`);
    return response.data;
  },

  createBranchUser: async (branchId: string, userData: any) => {
    const response = await api.post(`/branches/${branchId}/users`, userData);
    return response.data;
  },

  updateBranchUser: async (branchId: string, userId: string, userData: any) => {
    const response = await api.put(`/branches/${branchId}/users/${userId}`, userData);
    return response.data;
  },

  deleteBranchUser: async (branchId: string, userId: string) => {
    const response = await api.delete(`/branches/${branchId}/users/${userId}`);
    return response.data;
  }
};
