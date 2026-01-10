import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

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
  approveOrder: async (orderId: string, comments?: string) => {
    const response = await axios.put(`${API_URL}/orders/${orderId}/approve`, 
      { comments },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Reject order
  rejectOrder: async (orderId: string, rejectionReason: string) => {
    const response = await axios.put(`${API_URL}/orders/${orderId}/reject`, 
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
