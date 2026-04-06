import api from '@/services/api';

export interface SavedAddress {
  _id: string;
  branchId: string;
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  usageCount: number;
  lastUsedAt: string;
  isActive: boolean;
}

export interface AddressFormData {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  label?: string;
}

export const savedAddressService = {
  getSavedAddresses: async (branchId: string): Promise<SavedAddress[]> => {
    const response = await api.get(`/branches/${branchId}/saved-addresses`);
    return response.data.data || [];
  },

  createSavedAddress: async (branchId: string, data: AddressFormData) => {
    const response = await api.post(`/branches/${branchId}/saved-addresses`, data);
    return response.data;
  },

  deleteSavedAddress: async (branchId: string, addressId: string) => {
    const response = await api.delete(`/branches/${branchId}/saved-addresses/${addressId}`);
    return response.data;
  },
};
