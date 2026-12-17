import { api } from '../api/client';

export const scanTicket = (qrToken) => api.post('/tickets/scan', { qr_token: qrToken });

export const transferTicket = (ticketId, email) => api.post(`/tickets/${ticketId}/transfer`, { email });

export const getTicketQrToken = (ticketId) => api.get(`/tickets/${ticketId}/qr-token`);

// Billets d'un événement avec leur type et leur propriétaire (organisateur de l'événement ou admin)
export const getEventTickets = (eventId, signal) => api.get(`/events/${eventId}/tickets`, { signal });
