import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth';
import {
  create,
  list,
  search,
  update,
  remove,
  addSeatsToEvent,
} from '../controllers/event.controller';
import { book } from '../controllers/booking.controller';

const router = Router();

// All event routes require authentication
router.use(authenticate);

// GET /api/events/search  — must come before /:id routes
router.get('/search', search);

// GET /api/events
router.get('/', list);

// POST /api/events  (Admin only)
router.post('/', requireAdmin, create);

// PUT /api/events/:id  (Admin only)
router.put('/:id', requireAdmin, update);

// DELETE /api/events/:id  (Admin only)
router.delete('/:id', requireAdmin, remove);

// POST /api/events/:id/add-seats  (Admin only)
router.post('/:id/add-seats', requireAdmin, addSeatsToEvent);

// POST /api/events/:id/book
router.post('/:id/book', book);

export default router;
