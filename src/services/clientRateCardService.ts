import api from './api'

export const clientRateCardService = {
  getMyRateCards: (params?: { page?: number; limit?: number }) =>
    api.get('/client-rate-cards/my-rate-cards', { params }),
}
