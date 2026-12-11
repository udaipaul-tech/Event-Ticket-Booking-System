import api from './client';
import { Event, EventFormData, SearchFilters } from '../types';

export const eventsApi = {
  getAll: () => api.get<Event[]>('/events'),

  search: (filters: SearchFilters) => api.get<Event[]>('/events/search', { params: filters }),

  create: (data: EventFormData) => api.post<Event>('/events', data),

  update: (id: number, data: Partial<EventFormData>) => api.put<Event>(`/events/${id}`, data),

  delete: (id: number) => api.delete(`/events/${id}`),

  addSeats: (id: number, seats: number) =>
    api.post<Event>(`/events/${id}/add-seats`, { seats }),

  bookTickets: (id: number, tickets: number) =>
    api.post(`/events/${id}/book`, { tickets }),
};
