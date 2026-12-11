import { Request } from 'express';

/**
 * Extends Express Request to carry the authenticated user payload
 * set by the auth middleware after JWT verification.
 */
export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
  };
}

export type UserRole = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';
