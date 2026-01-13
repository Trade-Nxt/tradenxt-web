import axios from 'axios';

// Environment-based API URL configuration
const getApiUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (import.meta.env.DEV) {
    return '/api/v1';
  }
  // Production fallback
  return 'https://tradenxt-server.azurewebsites.net/api/v1';
};

const API_URL = getApiUrl();

const getAuthHeader = () => {
  const storage = localStorage.getItem('auth-storage');
  const token = storage ? JSON.parse(storage).state?.token : '';
  return { Authorization: `Bearer ${token}` };
};

export const branchService = {
  // Get all branches for a customer
  getBranches: async (customerId: string, params?: { page?: number; limit?: number; search?: string }) => {
    // If no customerId provided, use direct branches endpoint for admin
    const endpoint = customerId ? 
      `${API_URL}/customers/${customerId}/branches` : 
      `${API_URL}/branches`;
    
    const response = await axios.get(endpoint, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  },

  // Get branch by ID
  getBranchById: async (branchId: string) => {
    const response = await axios.get(`${API_URL}/branches/${branchId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Create branch
  createBranch: async (customerId: string, branchData: any) => {
    // If no customerId provided, use direct branches endpoint for admin
    const endpoint = customerId ? 
      `${API_URL}/customers/${customerId}/branches` : 
      `${API_URL}/branches`;
    
    const response = await axios.post(endpoint, branchData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Update branch
  updateBranch: async (branchId: string, branchData: any) => {
    const response = await axios.put(`${API_URL}/branches/${branchId}`, branchData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Delete branch
  deleteBranch: async (branchId: string) => {
    const response = await axios.delete(`${API_URL}/branches/${branchId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get branch users
  getBranchUsers: async (branchId: string) => {
    const response = await axios.get(`${API_URL}/branches/${branchId}/users`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Create branch user
  createBranchUser: async (branchId: string, userData: any) => {
    const response = await axios.post(`${API_URL}/branches/${branchId}/users`, userData, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
