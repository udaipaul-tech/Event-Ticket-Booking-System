import { Router, type NextFunction, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { EventService } from '../services/eventService.js';
import { BookingService } from '../services/bookingService.js';
import { AppError } from '../types/domain.js';

function parseEventId(rawId: string | string[]): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError('Invalid event ID.', 400);
  }
  return id;
}

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void,
  requireAdmin: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  // All /api/events routes are protected
  router.use(authenticate);

  router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = await eventService.listEvents(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  // Search must precede /:id route
  router.get('/search', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = await eventService.searchEvents(
        req.query as Record<string, unknown>,
        includePast
      );
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parseEventId(req.params.id);
      const event = await eventService.getEventById(id);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const event = await eventService.createEvent((req.body ?? {}) as Record<string, unknown>);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parseEventId(req.params.id);
      const event = await eventService.updateEvent(id, (req.body ?? {}) as Record<string, unknown>);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parseEventId(req.params.id);
      await eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully.' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required.', 401);
      }
      const eventId = parseEventId(req.params.id);
      const result = await bookingService.bookTickets({
        userId: req.user.id,
        eventId,
        tickets: (req.body as { tickets?: unknown })?.tickets,
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = parseEventId(req.params.id);
        const event = await eventService.addSeats(id, (req.body as { seats?: unknown })?.seats);
        res.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
