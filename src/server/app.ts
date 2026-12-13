import express, { type NextFunction, type Request, type Response } from 'express';
import type { AppDatabase } from './db/sqlDatabase.js';
import { UserRepository } from './repositories/userRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { createRateLimiter, securityHeaders, type RateLimitOptions } from './middleware/securityMiddleware.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { AppError } from './types/domain.js';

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
