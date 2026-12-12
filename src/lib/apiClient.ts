import type { BookingItem, EventItem, SearchFilters, UserProfile } from '../types/api';

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiClientError';
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token: string | null = null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${response.status}`;
    throw new ApiClientError(message, response.status);
  }

  return data as T;
}

function buildSearchParams(filters: SearchFilters, includePast = false): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.venue.trim()) params.set('venue', filters.venue.trim());
  if (filters.category !== 'all') params.set('category', filters.category);
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.minPrice.trim()) params.set('minPrice', filters.minPrice.trim());
  if (filters.maxPrice.trim()) params.set('maxPrice', filters.maxPrice.trim());
  if (includePast) params.set('includePast', 'true');
  return params.toString();
}

export const apiClient = {
  getAdminStatus(): Promise<{ hasAdmin: boolean }> {
    return requestJson('/api/auth/admin-status');
  },

  setupInitialAdmin(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return requestJson('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  register(payload: {
    name: string;
    email: string;
    password: string;
    adminCode?: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listPublicEvents(filters?: SearchFilters): Promise<{ events: EventItem[] }> {
    const query = filters ? buildSearchParams(filters, false) : '';
    return requestJson(`/api/public/events${query ? `?${query}` : ''}`);
  },

  listEvents(token: string, includePast = false): Promise<{ events: EventItem[] }> {
    const qs = includePast ? '?includePast=true' : '';
    return requestJson(`/api/events${qs}`, {}, token);
  },

  searchEvents(
    token: string,
    filters: SearchFilters,
    includePast = false
  ): Promise<{ events: EventItem[] }> {
    const query = buildSearchParams(filters, includePast);
    return requestJson(`/api/events/search${query ? `?${query}` : ''}`, {}, token);
  },

  getEvent(token: string, id: number): Promise<{ event: EventItem }> {
    return requestJson(`/api/events/${id}`, {}, token);
  },

  createEvent(
    token: string,
    payload: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
      description: string;
      imageUrl: string | null;
    }
  ): Promise<{ event: EventItem }> {
    return requestJson(
      '/api/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    id: number,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
      description: string;
      imageUrl: string | null;
    }>
  ): Promise<{ event: EventItem }> {
    return requestJson(
      `/api/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: number): Promise<{ message: string }> {
    return requestJson(`/api/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: number, seats: number): Promise<{ event: EventItem }> {
    return requestJson(
      `/api/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(
    token: string,
    eventId: number,
    tickets: number
  ): Promise<{ booking: BookingItem; event: EventItem }> {
    return requestJson(
      `/api/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
    return requestJson('/api/bookings/me', {}, token);
  },

  cancelBooking(
    token: string,
    bookingId: number
  ): Promise<{ booking: BookingItem; event: EventItem }> {
    return requestJson(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }, token);
  },
};
