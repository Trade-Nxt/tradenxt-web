import axios from 'axios';

// Environment-based API URL configuration
const getApiUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (import.meta.env.DEV) {
    return '/api/v1';
  }
  return 'https://tradenxt-server.azurewebsites.net/api/v1';
};

const API_URL = getApiUrl();

const getAuthHeader = () => {
  const storage = localStorage.getItem('auth-storage');
  const token = storage ? JSON.parse(storage).state?.token : '';
  return { Authorization: `Bearer ${token}` };
};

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

export const branchService = {
  getBranches: async (customerId: string, params?: { page?: number; limit?: number; search?: string }) => {
    const endpoint = customerId
      ? `${API_URL}/customers/${customerId}/branches`
      : `${API_URL}/branches`;
    const response = await axios.get(endpoint, { headers: getAuthHeader(), params });
    return response.data;
  },

  getBranchById: async (branchId: string) => {
    const response = await axios.get(`${API_URL}/branches/${branchId}`, { headers: getAuthHeader() });
    return response.data;
  },

  createBranch: async (customerId: string, branchData: any) => {
    const endpoint = customerId
      ? `${API_URL}/customers/${customerId}/branches`
      : `${API_URL}/branches`;
    const response = await axios.post(endpoint, branchData, { headers: getAuthHeader() });
    return response.data;
  },

  updateBranch: async (branchId: string, branchData: any) => {
    const response = await axios.patch(`${API_URL}/branches/${branchId}`, branchData, { headers: getAuthHeader() });
    return response.data;
  },

  deleteBranch: async (branchId: string) => {
    const response = await axios.delete(`${API_URL}/branches/${branchId}`, { headers: getAuthHeader() });
    return response.data;
  },

  getBranchUsers: async (branchId: string) => {
    const response = await axios.get(`${API_URL}/branches/${branchId}/users`, { headers: getAuthHeader() });
    return response.data;
  },

  createBranchUser: async (branchId: string, userData: any) => {
    const response = await axios.post(`${API_URL}/branches/${branchId}/users`, userData, { headers: getAuthHeader() });
    return response.data;
  }
};
