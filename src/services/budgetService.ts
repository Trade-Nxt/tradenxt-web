import api from './api';

export const budgetService = {
  getMainBudget: async () => {
    const response = await api.get('/budgets/main');
    return response.data;
  },

  getBranchBudget: async (branchId?: string) => {
    const url = branchId ? `/budgets/branch/${branchId}` : '/budgets/branch';
    const response = await api.get(url);
    return response.data;
  },

  getBudgetOverview: async () => {
    const response = await api.get('/budgets/overview');
    return response.data;
  },

  createBudget: async (budgetData: any) => {
    const response = await api.post('/budgets/allocate-branch', budgetData);
    return response.data;
  },

  updateBudget: async (budgetId: string, budgetData: any) => {
    const response = await api.put(`/budgets/${budgetId}`, budgetData);
    return response.data;
  },

  allocateBranchBudget: async (budgetData: any) => {
    const response = await api.post('/budgets/allocate-branch', budgetData);
    return response.data;
  },

  updateBranchBudget: async (branchId: string, budgetData: any) => {
    const response = await api.put(`/budgets/branch/${branchId}`, budgetData);
    return response.data;
  },

  getHQBudget: async () => {
    const response = await api.get('/budgets/hq');
    return response.data;
  },

  allocateHQBudget: async (budgetData: any) => {
    const response = await api.post('/budgets/allocate-hq', budgetData);
    return response.data;
  },

  recalculateBudgets: async () => {
    const response = await api.post('/budgets/recalculate');
    return response.data;
  }
};
