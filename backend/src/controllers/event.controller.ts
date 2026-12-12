import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import {
  createEvent,
  getAllEvents,
  getEventById,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../services/event.service';

/**
 * POST /api/events  (Admin only)
 */
export async function create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const event = await createEvent(req.body);
    res.status(201).json(event);
  } catch (err) {
    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
    } else {
      next(err);
    }
  }
}

/**
 * GET /api/events
 * Accepts optional ?all=true (admin) to include past events.
 */
export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const all = req.query.all === 'true' && req.user?.role === 'admin';
    const events = await getAllEvents(all);
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/events/search
 */
export async function search(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, venue, category, dateFrom, dateTo, priceMin, priceMax } = req.query;

    const events = await searchEvents({
      name: name as string | undefined,
      venue: venue as string | undefined,
      category: category as string | undefined,
      dateFrom: dateFrom as string | undefined,
      dateTo: dateTo as string | undefined,
      priceMin: priceMin !== undefined ? parseFloat(priceMin as string) : undefined,
      priceMax: priceMax !== undefined ? parseFloat(priceMax as string) : undefined,
    });

    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/events/:id  (Admin only)
 */
export async function update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseInt(req.params.id, 10);
    const event = await updateEvent(id, req.body);
    res.status(200).json(event);
  } catch (err) {
    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
    } else {
      next(err);
    }
  }
}

/**
 * DELETE /api/events/:id  (Admin only)
 */
export async function remove(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseInt(req.params.id, 10);
    await deleteEvent(id);
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    if (err instanceof Error) {
      res.status(404).json({ error: err.message });
    } else {
      next(err);
    }
  }
}

/**
 * POST /api/events/:id/add-seats  (Admin only)
 */
export async function addSeatsToEvent(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = parseInt(req.params.id, 10);
    const { seats } = req.body;
    const event = await addSeats(id, seats);
    res.status(200).json(event);
  } catch (err) {
    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
    } else {
      next(err);
    }
  }
}

/**
 * POST /api/events/:id/book
 */
export async function bookEvent(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  // Delegate to booking controller — this re-export keeps the route clean
  next();
}
