import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1';

const getAuthHeader = () => {
  const storage = localStorage.getItem('auth-storage');
  const token = storage ? JSON.parse(storage).state?.token : '';
  return { Authorization: `Bearer ${token}` };
};

export const budgetService = {
  // Allocate budget to branch
  allocateBranchBudget: async (budgetData: any) => {
    const response = await axios.post(`${API_URL}/budgets/allocate-branch`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get main budget overview
  getMainBudget: async () => {
    const response = await axios.get(`${API_URL}/budgets/main`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get branch budget
  getBranchBudget: async (branchId: string) => {
    const response = await axios.get(`${API_URL}/budgets/branch/${branchId}`, {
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

  // Update branch budget
  updateBranchBudget: async (branchId: string, budgetData: any) => {
    const response = await axios.put(`${API_URL}/budgets/branch/${branchId}`, budgetData, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
