import express, { type NextFunction, type Request, type Response } from 'express';
import type { AppDatabase } from './db/sqlDatabase';
import { UserRepository } from './repositories/userRepository';
import { EventRepository } from './repositories/eventRepository';
import { BookingRepository } from './repositories/bookingRepository';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { BookingService } from './services/bookingService';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { createRateLimiter, securityHeaders, type RateLimitOptions } from './middleware/securityMiddleware';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { AppError } from './types/domain';

export interface AppConfig {
  jwtSecret?: string;
  authRateLimit?: RateLimitOptions;
}

export function createApp(db: AppDatabase, config: AppConfig = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '1mb' }));

  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, config.jwtSecret);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository);

  const { authenticate, requireAdmin } = createAuthMiddleware(authService);
  const authLimiter = createRateLimiter(
    config.authRateLimit ?? { windowMs: 60_000, maxRequests: 40 }
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Read-only upcoming showcase for unauthenticated landing experience
  app.get('/api/public/events', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const hasFilters = Object.keys(req.query).length > 0;
      const events = hasFilters
        ? await eventService.searchEvents(req.query as Record<string, unknown>, false)
        : await eventService.listEvents(false);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/setup-admin', authLimiter);
  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use('/api/events', createEventRouter(eventService, bookingService, authenticate, requireAdmin));
  app.use('/api/bookings', createBookingRouter(bookingService, authenticate));

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized error handling middleware
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }

    res.status(500).json({ error: 'An unexpected internal error occurred.' });
  });

  return app;
}
