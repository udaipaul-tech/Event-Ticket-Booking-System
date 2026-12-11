import api from './client';
import { Booking } from '../types';

export const bookingsApi = {
  getMyBookings: () => api.get<Booking[]>('/bookings/me'),

  cancel: (id: number) => api.post<Booking>(`/bookings/${id}/cancel`),
};
