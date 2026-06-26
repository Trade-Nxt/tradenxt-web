import api from './api';

export interface CreateUserData {
  firstName: string;
  lastName: string;
  email: string;
  contactNo: string;
  departmentName?: string;
  designation?: string;
  branchId?: string;
  branchName?: string;
  branchLocation?: string;
  role?: string;
  userType?: string;
}

export interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  email?: string;
  contactNo?: string;
  departmentName?: string;
  designation?: string;
  branchName?: string;
  branchLocation?: string;
  role?: string;
  status?: 'active' | 'inactive';
}

export const userService = {
  // Get all users directly
  getAllUsers: async () => {
    const response = await api.get('/users', { params: { limit: 500 } });
    return response.data;
  },

  // Get users by branch
  getUsersByBranch: async (branchId: string) => {
    const response = await api.get(`/branches/${branchId}/users`);
    return response.data;
  },

  // Create new user directly (not under a branch)
  createUser: async (userData: CreateUserData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  // Get user by ID
  getUserById: async (userId: string) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  // Update user
  updateUser: async (userId: string, userData: UpdateUserData) => {
    const response = await api.put(`/users/${userId}`, userData);
    return response.data;
  },

  // Delete user
  deleteUser: async (userId: string) => {
    const response = await api.delete(`/users/${userId}`);
    return response.data;
  },

  // Update user status
  updateUserStatus: async (userId: string, status: 'active' | 'inactive') => {
    const response = await api.patch(`/users/${userId}/status`, { status });
    return response.data;
  }
};