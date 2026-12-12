import type Database from 'better-sqlite3';
import {
  AppError,
  type BookingRecord,
  type BookingStatus,
  type BookingWithEvent,
  type EventCategory,
  type EventRecord,
} from '../types/domain';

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
  constructor(private readonly db: Database.Database) {}

  findByUserId(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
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
        ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as RawBookingJoinedRow[];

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

  bookTicketsAtomic(params: {
    userId: number;
    eventId: number;
    tickets: number;
    nowIso: string;
  }): { booking: BookingRecord; event: EventRecord } {
    const tx = this.db.transaction(() => {
      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(params.eventId) as RawEventRow | undefined;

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

      const updateResult = this.db
        .prepare(
          'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ?'
        )
        .run(params.tickets, params.nowIso, params.eventId, params.tickets);

      if (updateResult.changes !== 1) {
        throw new AppError('Seat inventory changed during checkout. Please try again.', 409);
      }

      const totalPrice = Number((eventRow.ticket_price * params.tickets).toFixed(2));
      const insertInfo = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(params.userId, params.eventId, params.tickets, totalPrice, params.nowIso);

      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(Number(insertInfo.lastInsertRowid)) as RawBookingRow;
      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(params.eventId) as RawEventRow;

      return {
        booking: mapBookingRow(bookingRow),
        event: mapEventRow(updatedEventRow),
      };
    });

    return tx();
  }

  cancelBookingAtomic(params: {
    bookingId: number;
    userId: number;
    nowIso: string;
  }): { booking: BookingRecord; event: EventRecord } {
    const tx = this.db.transaction(() => {
      const row = this.db
        .prepare(
          `SELECT b.*, e.date_time AS event_date_time
           FROM bookings b
           INNER JOIN events e ON e.id = b.event_id
           WHERE b.id = ?`
        )
        .get(params.bookingId) as (RawBookingRow & { event_date_time: string }) | undefined;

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

      const cancelResult = this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
        .run(params.bookingId);

      if (cancelResult.changes !== 1) {
        throw new AppError('Booking could not be cancelled.', 409);
      }

      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
        .run(row.tickets, params.nowIso, row.event_id);

      const updatedBooking = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(params.bookingId) as RawBookingRow;
      const updatedEvent = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(row.event_id) as RawEventRow;

      return {
        booking: mapBookingRow(updatedBooking),
        event: mapEventRow(updatedEvent),
      };
    });

    return tx();
  }
}
