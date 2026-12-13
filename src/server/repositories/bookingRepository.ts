import type { AppDatabase, SqlExecutor } from '../db/sqlDatabase.js';
import {
  AppError,
  type BookingRecord,
  type BookingStatus,
  type BookingWithEvent,
  type EventCategory,
  type EventRecord,
} from '../types/domain.js';

interface RawBookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface RawBookingJoinedRow extends RawBookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: EventCategory;
  event_date_time: string;
  ticket_price_at_event: number;
  image_url: string | null;
}

interface RawEventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  description: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

function mapBookingRow(row: RawBookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

function mapEventRow(row: RawEventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    description: row.description,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class BookingRepository {
  constructor(private readonly db: AppDatabase) {}

  async findByUserId(userId: number): Promise<BookingWithEvent[]> {
    const { rows } = await this.db.query<RawBookingJoinedRow>(
        `SELECT
          b.id,
          b.user_id,
          b.event_id,
          b.tickets,
          b.total_price,
          b.booked_at,
          b.status,
          e.event_code,
          e.name AS event_name,
          e.venue,
          e.category,
          e.date_time AS event_date_time,
          e.ticket_price AS ticket_price_at_event,
          e.image_url
        FROM bookings b
        INNER JOIN events e ON e.id = b.event_id
        WHERE b.user_id = ?
        ORDER BY b.booked_at DESC, b.id DESC`,
      [userId]
    );

    return rows.map((row) => ({
      ...mapBookingRow(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPriceAtEvent: row.ticket_price_at_event,
      imageUrl: row.image_url,
    }));
  }

  async bookTicketsAtomic(params: {
    userId: number;
    eventId: number;
    tickets: number;
    nowIso: string;
  }): Promise<{ booking: BookingRecord; event: EventRecord }> {
    return this.db.transaction(async (tx: SqlExecutor) => {
      const { rows: eventRows } = await tx.query<RawEventRow>(
        'SELECT * FROM events WHERE id = ? FOR UPDATE',
        [params.eventId]
      );
      const eventRow = eventRows[0];

      if (!eventRow) {
        throw new AppError('Event not found.', 404);
      }

      if (new Date(eventRow.date_time).getTime() <= new Date(params.nowIso).getTime()) {
        throw new AppError('Cannot book tickets for a past event.', 400);
      }

      if (eventRow.seats_available < params.tickets) {
        throw new AppError(
          `Only ${eventRow.seats_available} seat${eventRow.seats_available === 1 ? '' : 's'} remaining for this event.`,
          400
        );
      }

      const { rows: updatedEventIds } = await tx.query<{ id: number }>(
        'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ? RETURNING id',
        [params.tickets, params.nowIso, params.eventId, params.tickets]
      );

      if (updatedEventIds.length !== 1) {
        throw new AppError('Seat inventory changed during checkout. Please try again.', 409);
      }

      const totalPrice = Number((eventRow.ticket_price * params.tickets).toFixed(2));
      const { rows: bookingIds } = await tx.query<{ id: number }>(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')
           RETURNING id`,
        [params.userId, params.eventId, params.tickets, totalPrice, params.nowIso]
      );

      const { rows: bookingRows } = await tx.query<RawBookingRow>(
        'SELECT * FROM bookings WHERE id = ?',
        [Number(bookingIds[0]?.id)]
      );
      const { rows: updatedEventRows } = await tx.query<RawEventRow>(
        'SELECT * FROM events WHERE id = ?',
        [params.eventId]
      );
      const bookingRow = bookingRows[0];
      const updatedEventRow = updatedEventRows[0];
      if (!bookingRow || !updatedEventRow) {
        throw new Error('Failed to retrieve completed booking transaction.');
      }

      return {
        booking: mapBookingRow(bookingRow),
        event: mapEventRow(updatedEventRow),
      };
    });
  }

  async cancelBookingAtomic(params: {
    bookingId: number;
    userId: number;
    nowIso: string;
  }): Promise<{ booking: BookingRecord; event: EventRecord }> {
    return this.db.transaction(async (tx: SqlExecutor) => {
      const { rows } = await tx.query<RawBookingRow & { event_date_time: string }>(
          `SELECT b.*, e.date_time AS event_date_time
           FROM bookings b
           INNER JOIN events e ON e.id = b.event_id
           WHERE b.id = ?`,
        [params.bookingId]
      );
      const row = rows[0];

      if (!row) {
        throw new AppError('Booking not found.', 404);
      }

      if (row.user_id !== params.userId) {
        throw new AppError('You are only permitted to cancel your own bookings.', 403);
      }

      if (row.status === 'cancelled') {
        throw new AppError('This booking is already cancelled.', 400);
      }

      if (new Date(row.event_date_time).getTime() <= new Date(params.nowIso).getTime()) {
        throw new AppError('Cannot cancel a booking after the event has already started.', 400);
      }

      const { rows: cancelledIds } = await tx.query<{ id: number }>(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed' RETURNING id",
        [params.bookingId]
      );

      if (cancelledIds.length !== 1) {
        throw new AppError('Booking could not be cancelled.', 409);
      }

      await tx.query(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?',
        [row.tickets, params.nowIso, row.event_id]
      );

      const { rows: updatedBookings } = await tx.query<RawBookingRow>(
        'SELECT * FROM bookings WHERE id = ?',
        [params.bookingId]
      );
      const { rows: updatedEvents } = await tx.query<RawEventRow>(
        'SELECT * FROM events WHERE id = ?',
        [row.event_id]
      );
      const updatedBooking = updatedBookings[0];
      const updatedEvent = updatedEvents[0];
      if (!updatedBooking || !updatedEvent) {
        throw new Error('Failed to retrieve cancelled booking transaction.');
      }

      return {
        booking: mapBookingRow(updatedBooking),
        event: mapEventRow(updatedEvent),
      };
    });
  }
}
