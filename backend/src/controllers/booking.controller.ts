import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { bookTickets, getUserBookings, cancelBooking } from '../services/booking.service';

/**
 * POST /api/events/:id/book
 * Books tickets for the authenticated user.
 */
export async function book(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const eventId = parseInt(req.params.id, 10);
    const userId = req.user!.id;
    const { tickets } = req.body;

    const booking = await bookTickets(userId, eventId, tickets);
    res.status(201).json(booking);
  } catch (err) {
    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
    } else {
      next(err);
    }
  }
}

/**
 * GET /api/bookings/me
 * Returns the authenticated user's bookings.
 */
export async function getMyBookings(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const bookings = await getUserBookings(userId);
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/bookings/:id/cancel
 * Cancels a booking (only the booking owner may do this).
 */
export async function cancel(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const userId = req.user!.id;

    const booking = await cancelBooking(bookingId, userId);
    res.status(200).json(booking);
  } catch (err) {
    if (err instanceof Error) {
      const status = err.message.includes('not found') ? 404 : 400;
      res.status(status).json({ error: err.message });
    } else {
      next(err);
    }
  }
}
