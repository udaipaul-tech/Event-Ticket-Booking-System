import type Database from 'better-sqlite3';
import type { EventCategory, EventRecord } from '../types/domain';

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

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
  imageUrl: string | null;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
  description?: string;
  imageUrl?: string | null;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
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

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as RawEventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ? COLLATE NOCASE')
      .get(eventCode.trim()) as RawEventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  listUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as RawEventRow[];
    return rows.map(mapEventRow);
  }

  listAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as RawEventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }

    const escapeLike = (term: string) => term.replace(/[\\%_]/g, (ch) => `\\${ch}`);

    if (filters.q) {
      const pattern = `%${escapeLike(filters.q)}%`;
      clauses.push("(name LIKE ? ESCAPE '\\' OR venue LIKE ? ESCAPE '\\' OR event_code LIKE ? ESCAPE '\\')");
      params.push(pattern, pattern, pattern);
    }

    if (filters.name) {
      clauses.push("name LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.name)}%`);
    }

    if (filters.venue) {
      clauses.push("venue LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.venue)}%`);
    }

    if (filters.category) {
      clauses.push('category = ?');
      params.push(filters.category);
    }

    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const sql = `SELECT * FROM events ${whereSql} ORDER BY date_time ASC`;
    const rows = this.db.prepare(sql).all(...params) as RawEventRow[];
    return rows.map(mapEventRow);
  }

  create(data: CreateEventData): EventRecord {
    const now = new Date().toISOString();
    const info = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, description, image_url, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.dateTime,
        data.ticketPrice,
        data.seatsAvailable,
        data.description,
        data.imageUrl,
        now,
        now
      );

    const created = this.findById(Number(info.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created event');
    }
    return created;
  }

  update(id: number, data: UpdateEventData): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE events SET
          event_code = ?,
          name = ?,
          venue = ?,
          category = ?,
          date_time = ?,
          ticket_price = ?,
          seats_available = ?,
          description = ?,
          image_url = ?,
          updated_at = ?
        WHERE id = ?`
      )
      .run(
        data.eventCode ?? existing.eventCode,
        data.name ?? existing.name,
        data.venue ?? existing.venue,
        data.category ?? existing.category,
        data.dateTime ?? existing.dateTime,
        data.ticketPrice ?? existing.ticketPrice,
        data.seatsAvailable ?? existing.seatsAvailable,
        data.description ?? existing.description,
        data.imageUrl !== undefined ? data.imageUrl : existing.imageUrl,
        now,
        id
      );

    return this.findById(id);
  }

  addSeats(id: number, seatsToAdd: number): EventRecord | null {
    const now = new Date().toISOString();
    const info = this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?'
      )
      .run(seatsToAdd, now, id);

    if (info.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  deleteById(id: number): boolean {
    const info = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return info.changes > 0;
  }

  deleteIfNoConfirmedBookings(id: number): 'deleted' | 'not_found' | 'has_confirmed_bookings' {
    const tx = this.db.transaction(() => {
      const exists = this.db.prepare('SELECT id FROM events WHERE id = ?').get(id) as
        | { id: number }
        | undefined;
      if (!exists) {
        return 'not_found' as const;
      }

      const confirmedRow = this.db
        .prepare("SELECT COUNT(*) AS count FROM bookings WHERE event_id = ? AND status = 'confirmed'")
        .get(id) as { count: number };

      if (confirmedRow.count > 0) {
        return 'has_confirmed_bookings' as const;
      }

      this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
      return 'deleted' as const;
    });

    return tx();
  }
}
