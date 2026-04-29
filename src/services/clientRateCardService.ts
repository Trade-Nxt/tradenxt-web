import api from './api'

export const clientRateCardService = {
  getMyRateCards: (params?: { page?: number; limit?: number; productId?: string; showAll?: boolean }) =>
    api.get('/client-rate-cards/my-rate-cards', { params }),

  getMyRateCardById: (id: string) =>
    api.get(`/client-rate-cards/my-rate-cards/${id}`),

  myPriceLookup: (params: { productId: string; quantity?: number }) =>
    api.get('/client-rate-cards/my-price-lookup', { params }),
}
