import axios from 'axios';

const getApiUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
  return '/api/v1';
};

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  // Read token from Zustand store state (works across storage backends)
  try {
    const stored = sessionStorage.getItem('auth-storage') || localStorage.getItem('auth-storage');
    if (stored) {
      const { state } = JSON.parse(stored);
      const token = state?.token;
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch { /* silent */ }
  return config;
});

export interface OrderItem {
  productId: string;
  quantity: number;
}

export interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ShippingAddressOverride {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  label?: string;
}

export const orderService = {
  createOrder: async (
    items: OrderItem[],
    deliveryAddress?: DeliveryAddress,
    shippingAddressOverride?: ShippingAddressOverride,
    deliveryRecipientName?: string
  ) => {
    const payload: Record<string, any> = { items };
    if (deliveryAddress) payload.deliveryAddress = deliveryAddress;
    if (shippingAddressOverride) payload.shippingAddressOverride = shippingAddressOverride;
    if (deliveryRecipientName) payload.deliveryRecipientName = deliveryRecipientName;
    const response = await api.post('/orders', payload);
    return response.data;
  },

  getOrders: async () => {
    const response = await api.get('/orders?limit=10000');
    return response.data;
  },

  getOrderById: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  uploadDeliveryProof: async (orderId: string, imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);
    const response = await api.post(`/orders/${orderId}/delivery-proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  updateOrderStatus: async (orderId: string, status: string, comments?: string) => {
    const response = await api.put(`/orders/${orderId}/status`, { status, comments });
    return response.data;
  },

  // Get delivery proof for an order
  getDeliveryProof: async (orderId: string) => {
    const response = await api.get(`/orders/${orderId}/delivery-proof`);
    return response.data;
  },

  createAdHocOrder: async (adhocDetails: {
    itemName: string;
    itemDescription: string;
    quantity: number;
    unit: string;
    estimatedPrice: number;
    justification: string;
    urgency: 'normal' | 'urgent';
  }) => {
    const response = await api.post('/orders', {
      orderType: 'adhoc',
      adhocDetails,
    });
    return response.data;
  },

  uploadAdhocImage: async (orderId: string, imageFile: File) => {
    const formData = new FormData();
    formData.append('referenceImage', imageFile);
    const response = await api.post(`/orders/${orderId}/adhoc-image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  submitQuotePrice: async (orderId: string, data: { quotedPrice: number; hsnCode: string }) => {
    const response = await api.patch(`/orders/${orderId}/quote-price`, data);
    return response.data;
  },

  approveQuote: async (orderId: string, data: { approved: boolean; rejectionReason?: string }) => {
    const response = await api.post(`/orders/${orderId}/approve-quote`, data);
    return response.data;
  },

  getEligibleVendors: async (orderId: string) => {
    const response = await api.get(`/routing/eligible-vendors/${orderId}`);
    return response.data;
  },

  autoAssignVendor: async (orderId: string) => {
    const response = await api.post(`/routing/auto-assign/${orderId}`);
    return response.data;
  },

  manualAssignVendor: async (orderId: string, vendorId: string, items?: string[]) => {
    const response = await api.post(`/routing/manual-assign/${orderId}`, { vendorId, items });
    return response.data;
  },

  splitOrder: async (orderId: string, vendorAssignments: { vendorId: string; itemIds: string[] }[]) => {
    const response = await api.post(`/routing/split-order/${orderId}`, { vendorAssignments });
    return response.data;
  },
};
