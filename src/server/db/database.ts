import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { getDemoEvents } from './demoEvents.js';
import { adaptSqliteDatabase, type AppDatabase } from './sqlDatabase.js';

export interface DatabaseOptions {
  seedDemoEvents?: boolean;
}

/**
 * Opens a persistent SQLite database connection, enforces foreign keys and WAL mode,
 * initializes tables, and optionally seeds curated upcoming events on first run.
 */
export function createDatabase(
  dbFilePath: string = path.resolve(process.cwd(), 'data', 'meridian.db'),
  options: DatabaseOptions = { seedDemoEvents: true }
): AppDatabase {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbFilePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initializeSchema(db);

  if (options.seedDemoEvents) {
    seedInitialEvents(db);
  }

  return adaptSqliteDatabase(db);
}

function initializeSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'admin')) DEFAULT 'user',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('concert', 'conference', 'sports', 'theatre')),
      date_time TEXT NOT NULL,
      ticket_price REAL NOT NULL CHECK(ticket_price >= 0),
      seats_available INTEGER NOT NULL CHECK(seats_available >= 0),
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      event_id INTEGER NOT NULL,
      tickets INTEGER NOT NULL CHECK(tickets >= 1),
      total_price REAL NOT NULL CHECK(total_price >= 0),
      booked_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('confirmed', 'cancelled')) DEFAULT 'confirmed',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_events_date_time ON events(date_time);
    CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
    CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);
  `);
}

function seedInitialEvents(db: Database.Database): void {
  const now = new Date().toISOString();
  const row = db.prepare('SELECT COUNT(*) as count FROM events').get() as { count: number };
  const seedRows = getDemoEvents();

  const insertIgnoreStmt = db.prepare(`
    INSERT OR IGNORE INTO events (
      event_code, name, venue, category, date_time, ticket_price, seats_available, description, image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  if (row.count === 0) {
    const tx = db.transaction(() => {
      for (const item of seedRows) {
        insertIgnoreStmt.run(
          item.eventCode,
          item.name,
          item.venue,
          item.category,
          item.dateTime,
          item.ticketPrice,
          item.seatsAvailable,
          item.description,
          item.imageUrl,
          now,
          now
        );
      }
    });
    tx();
    return;
  }

  // Upgrade existing seeded demo catalogs cleanly without overwriting custom user edits
  db.prepare(
    `UPDATE events SET image_url = ?, updated_at = ? WHERE event_code = 'SYMP-308' AND image_url IS NULL`
  ).run('/src/assets/images/event_systems_forum_1797027652163.jpg', now);

  if (row.count <= 6) {
    const tx = db.transaction(() => {
      for (const item of seedRows.slice(6)) {
        insertIgnoreStmt.run(
          item.eventCode,
          item.name,
          item.venue,
          item.category,
          item.dateTime,
          item.ticketPrice,
          item.seatsAvailable,
          item.description,
          item.imageUrl,
          now,
          now
        );
      }
    });
    tx();
  }
}
