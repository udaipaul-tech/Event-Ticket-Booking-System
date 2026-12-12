import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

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
): Database.Database {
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

  return db;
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

function futureIsoDate(daysFromNow: number, hourUtc: number): string {
  const target = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  target.setUTCHours(hourUtc, 0, 0, 0);
  return target.toISOString();
}

function seedInitialEvents(db: Database.Database): void {
  const now = new Date().toISOString();
  const row = db.prepare('SELECT COUNT(*) as count FROM events').get() as { count: number };

  const seedRows = [
    [
      'PHIL-2026',
      'Nocturne for Brass & Acoustic Timber',
      'Meridian Philharmonic Hall, Wing A',
      'concert',
      futureIsoDate(7, 19),
      95.0,
      140,
      'An evening chamber symphony pairing contemporary brass arrangements with acoustic cello quartets in our flagship cedar concert hall.',
      '/src/assets/images/hero_concert_hall_1797021987864.jpg',
    ],
    [
      'JAZZ-104',
      'Midnight Quintet: Blue Note Sessions',
      'Vault Cabaret Stage, Downtown',
      'concert',
      futureIsoDate(11, 21),
      68.0,
      64,
      'Intimate acoustic quartet featuring tenor saxophone, upright bass, and grand piano performing original compositions and post-bop classics.',
      '/src/assets/images/event_jazz_symphony_1797021987577.jpg',
    ],
    [
      'IDSE-2026',
      'International Design & Software Craft Summit',
      'Brutalist Forum Auditorium',
      'conference',
      futureIsoDate(16, 15),
      240.0,
      220,
      'Two-day architectural systems, distributed engineering, and product typography symposium led by principal engineers and design directors.',
      '/src/assets/images/event_tech_conference_1797021988382.jpg',
    ],
    [
      'OPEN-902',
      'Meridian Floodlight Tennis Invitational',
      'Emerald Centre Court Stadium',
      'sports',
      futureIsoDate(22, 20),
      135.0,
      310,
      'Quarterfinal and championship night session under floodlights featuring top-ranked singles contenders in a three-set exhibition.',
      '/src/assets/images/event_championship_tennis_1797021987634.jpg',
    ],
    [
      'THTR-411',
      'The Glass Architecture — Act I & II',
      'Blackbox Pavilion Stage',
      'theatre',
      futureIsoDate(29, 19),
      82.0,
      48,
      'Contemporary three-act dramatic production exploring memory, brutalist form, and chiaroscuro stagecraft with live percussive score.',
      '/src/assets/images/event_avant_theatre_1797021988926.jpg',
    ],
    [
      'SYMP-308',
      'Distributed Systems & Reliability Forum',
      'Civic Science Lecture Hall',
      'conference',
      futureIsoDate(36, 14),
      175.0,
      18,
      'Focused single-track engineering workshop covering deterministic testing, consensus protocols, and zero-downtime database migrations.',
      '/src/assets/images/event_systems_forum_1797027652163.jpg',
    ],
    [
      'CHAM-512',
      'Vivaldi & Glass: Candlelight Strings',
      'St. Jude Stone Cloister Theatre',
      'theatre',
      futureIsoDate(42, 20),
      110.0,
      72,
      'An intimate evening recital by the Meridian String Quartet illuminated by candlelight inside the historic stone cloister.',
      '/src/assets/images/event_chamber_strings_1797027654832.jpg',
    ],
    [
      'HOOP-740',
      'Meridian Arena Invitational Finals',
      'Northgate Hardwood Arena',
      'sports',
      futureIsoDate(48, 19),
      148.0,
      165,
      'Championship basketball showcase under arena spotlights featuring top regional contenders in a four-quarter title decider.',
      '/src/assets/images/event_basketball_finals_1797027655322.jpg',
    ],
  ] as const;

  const insertIgnoreStmt = db.prepare(`
    INSERT OR IGNORE INTO events (
      event_code, name, venue, category, date_time, ticket_price, seats_available, description, image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  if (row.count === 0) {
    const tx = db.transaction(() => {
      for (const item of seedRows) {
        insertIgnoreStmt.run(...item, now, now);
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
        insertIgnoreStmt.run(...item, now, now);
      }
    });
    tx();
  }
}
