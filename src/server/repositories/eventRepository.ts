import type { AppDatabase, SqlExecutor } from '../db/sqlDatabase.js';
import type { EventCategory, EventRecord } from '../types/domain.js';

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
  constructor(private readonly db: AppDatabase) {}

  async findById(id: number): Promise<EventRecord | null> {
    const { rows } = await this.db.query<RawEventRow>('SELECT * FROM events WHERE id = ?', [id]);
    const row = rows[0];
    return row ? mapEventRow(row) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const { rows } = await this.db.query<RawEventRow>(
      'SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)',
      [eventCode.trim()]
    );
    const row = rows[0];
    return row ? mapEventRow(row) : null;
  }

  async listUpcoming(nowIso: string): Promise<EventRecord[]> {
    const { rows } = await this.db.query<RawEventRow>(
      'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC',
      [nowIso]
    );
    return rows.map(mapEventRow);
  }

  async listAll(): Promise<EventRecord[]> {
    const { rows } = await this.db.query<RawEventRow>('SELECT * FROM events ORDER BY date_time ASC');
    return rows.map(mapEventRow);
  }

  async search(filters: EventSearchFilters, nowIso: string): Promise<EventRecord[]> {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }

    const escapeLike = (term: string) => term.replace(/[\\%_]/g, (ch) => `\\${ch}`);

    if (filters.q) {
      const pattern = `%${escapeLike(filters.q)}%`;
      clauses.push("(LOWER(name) LIKE LOWER(?) ESCAPE '\\' OR LOWER(venue) LIKE LOWER(?) ESCAPE '\\' OR LOWER(event_code) LIKE LOWER(?) ESCAPE '\\')");
      params.push(pattern, pattern, pattern);
    }

    if (filters.name) {
      clauses.push("LOWER(name) LIKE LOWER(?) ESCAPE '\\'");
      params.push(`%${escapeLike(filters.name)}%`);
    }

    if (filters.venue) {
      clauses.push("LOWER(venue) LIKE LOWER(?) ESCAPE '\\'");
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
    const { rows } = await this.db.query<RawEventRow>(sql, params);
    return rows.map(mapEventRow);
  }

  async create(data: CreateEventData): Promise<EventRecord> {
    const now = new Date().toISOString();
    const { rows } = await this.db.query<{ id: number }>(
      `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, description, image_url, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id`,
      [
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
        now,
      ]
    );

    const created = await this.findById(Number(rows[0]?.id));
    if (!created) {
      throw new Error('Failed to retrieve created event');
    }
    return created;
  }

  async update(id: number, data: UpdateEventData): Promise<EventRecord | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    await this.db.query(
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
        WHERE id = ?`,
      [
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
        id,
      ]
    );

    return await this.findById(id);
  }

  async addSeats(id: number, seatsToAdd: number): Promise<EventRecord | null> {
    const now = new Date().toISOString();
    const { rows } = await this.db.query<{ id: number }>(
      'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ? RETURNING id',
      [seatsToAdd, now, id]
    );

    if (rows.length === 0) {
      return null;
    }
    return await this.findById(id);
  }

  async deleteById(id: number): Promise<boolean> {
    const { rows } = await this.db.query<{ id: number }>(
      'DELETE FROM events WHERE id = ? RETURNING id',
      [id]
    );
    return rows.length > 0;
  }

  async deleteIfNoConfirmedBookings(
    id: number
  ): Promise<'deleted' | 'not_found' | 'has_confirmed_bookings'> {
    return this.db.transaction(async (tx: SqlExecutor) => {
      const { rows: exists } = await tx.query<{ id: number }>(
        'SELECT id FROM events WHERE id = ? FOR UPDATE',
        [id]
      );
      if (exists.length === 0) {
        return 'not_found' as const;
      }

      const { rows: counts } = await tx.query<{ count: number | string }>(
        "SELECT COUNT(*) AS count FROM bookings WHERE event_id = ? AND status = 'confirmed'",
        [id]
      );

      if (Number(counts[0]?.count ?? 0) > 0) {
        return 'has_confirmed_bookings' as const;
      }

      await tx.query('DELETE FROM events WHERE id = ?', [id]);
      return 'deleted' as const;
    });
  }
}
