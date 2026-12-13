import { Router, type NextFunction, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { BookingService } from '../services/bookingService.js';
import { AppError } from '../types/domain.js';

function parseBookingId(rawId: string | string[]): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError('Invalid booking ID.', 400);
  }
  return id;
}

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required.', 401);
      }
      const bookings = await bookingService.getUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required.', 401);
      }
      const bookingId = parseBookingId(req.params.id);
      const result = await bookingService.cancelBooking({
        bookingId,
        userId: req.user.id,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
