export type UserRole = 'user' | 'admin';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  eventCode: string;
  eventName: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  ticketPriceAtEvent: number;
  imageUrl: string | null;
}

export interface AuthTokenPayload {
  sub: number;
  email: string;
  role: UserRole;
  name: string;
}

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}
