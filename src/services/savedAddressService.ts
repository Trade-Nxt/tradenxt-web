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
  getSavedAddresses: async (id: string, useCustomerRoute = false): Promise<SavedAddress[]> => {
    const base = useCustomerRoute ? `/customers/${id}/saved-addresses` : `/branches/${id}/saved-addresses`;
    const response = await api.get(base);
    return response.data.data || [];
  },

  createSavedAddress: async (id: string, data: AddressFormData, useCustomerRoute = false) => {
    const base = useCustomerRoute ? `/customers/${id}/saved-addresses` : `/branches/${id}/saved-addresses`;
    const response = await api.post(base, data);
    return response.data;
  },

  deleteSavedAddress: async (id: string, addressId: string, useCustomerRoute = false) => {
    const base = useCustomerRoute ? `/customers/${id}/saved-addresses` : `/branches/${id}/saved-addresses`;
    const response = await api.delete(`${base}/${addressId}`);
    return response.data;
  },
};
