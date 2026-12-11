import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getMyBookings, cancel } from '../controllers/booking.controller';

const router = Router();

router.use(authenticate);

// GET /api/bookings/me
router.get('/me', getMyBookings);

// POST /api/bookings/:id/cancel
router.post('/:id/cancel', cancel);

export default router;
