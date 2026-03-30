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

export const orderApprovalService = {
  // Get pending approval orders
  getPendingApprovals: async (params?: { page?: number; limit?: number; branchId?: string }) => {
    const response = await axios.get(`${API_URL}/orders/pending-approval`, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  },

  // Approve order
  approveOrder: async (orderId: string, comments?: string, targetPrice?: number) => {
    const response = await axios.post(`${API_URL}/orders/${orderId}/approve`, 
      { comments, ...(targetPrice !== undefined && { targetPrice }) },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Reject order
  rejectOrder: async (orderId: string, rejectionReason: string) => {
    const response = await axios.post(`${API_URL}/orders/${orderId}/reject`, 
      { rejectionReason },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Get branch orders
  getBranchOrders: async (branchId: string, params?: { page?: number; limit?: number; status?: string; approvalStatus?: string }) => {
    const response = await axios.get(`${API_URL}/orders/branch/${branchId}`, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  }
};
