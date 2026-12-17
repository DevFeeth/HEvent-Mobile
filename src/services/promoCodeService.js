import { api } from '../api/client';

export const getPromoCodesByEvent = (eventId, signal) => api.get(`/events/${eventId}/promo-codes`, { signal });

export const addPromoCode = (eventId, promoCode) => api.post(`/events/${eventId}/promo-codes`, promoCode);

export const deletePromoCode = (id) => api.delete(`/promo-codes/${id}`);
