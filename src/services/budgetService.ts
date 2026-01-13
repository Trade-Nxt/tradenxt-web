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

export const budgetService = {
  // Get main budget overview
  getMainBudget: async () => {
    const response = await axios.get(`${API_URL}/budgets/main`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get branch budget
  getBranchBudget: async (branchId?: string) => {
    const url = branchId ? `${API_URL}/budgets/branch/${branchId}` : `${API_URL}/budgets/branch`;
    const response = await axios.get(url, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get budget overview
  getBudgetOverview: async () => {
    const response = await axios.get(`${API_URL}/budgets/overview`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Create budget
  createBudget: async (budgetData: any) => {
    const response = await axios.post(`${API_URL}/budgets`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Update budget
  updateBudget: async (budgetId: string, budgetData: any) => {
    const response = await axios.put(`${API_URL}/budgets/${budgetId}`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Allocate budget to branch (legacy)
  allocateBranchBudget: async (budgetData: any) => {
    const response = await axios.post(`${API_URL}/budgets/allocate-branch`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Update branch budget (legacy)
  updateBranchBudget: async (branchId: string, budgetData: any) => {
    const response = await axios.put(`${API_URL}/budgets/branch/${branchId}`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
