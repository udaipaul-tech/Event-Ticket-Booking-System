import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type Database from 'better-sqlite3';
import { createDatabase } from '../src/server/db/database';
import { createApp } from '../src/server/app';

function futureIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

function pastIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

describe('Events Management & Search API', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-events-test-'));
    db = createDatabase(path.join(tmpDir, 'test.db'), { seedDemoEvents: false });
    app = createApp(db);

    const adminRes = await request(app).post('/api/auth/setup-admin').send({
      name: 'Admin User',
      email: 'admin@meridian.org',
      password: 'AdminPassword1!',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Standard Patron',
      email: 'patron@example.com',
      password: 'PatronPassword1!',
    });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('rejects unauthenticated access to protected event endpoints with 401', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events/search?category=concert')).status).toBe(401);
    expect((await request(app).post('/api/events').send({})).status).toBe(401);
  });

  it('forbids non-admin users from creating, updating, deleting, or adding seats to events', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'CON-101',
        name: 'Jazz Night',
        venue: 'Blue Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(createRes.status).toBe(403);

    const adminCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CON-101',
        name: 'Jazz Night',
        venue: 'Blue Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    const eventId = adminCreate.body.event.id;

    expect(
      (
        await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ name: 'Hacked' })
      ).status
    ).toBe(403);

    expect(
      (
        await request(app)
          .delete(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${userToken}`)
      ).status
    ).toBe(403);

    expect(
      (
        await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ seats: 10 })
      ).status
    ).toBe(403);
  });

  it('enforces unique event codes on creation and update (case-insensitive)', async () => {
    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SYMP-2026',
        name: 'Autumn Symphony',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 120,
        seatsAvailable: 80,
      });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'symp-2026',
        name: 'Another Event',
        venue: 'Small Hall',
        category: 'theatre',
        dateTime: futureIso(12),
        ticketPrice: 60,
        seatsAvailable: 40,
      });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toMatch(/event code/i);

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'THTR-2026',
        name: 'Stage Play',
        venue: 'Blackbox',
        category: 'theatre',
        dateTime: futureIso(14),
        ticketPrice: 75,
        seatsAvailable: 50,
      });

    const dupUpdate = await request(app)
      .put(`/api/events/${second.body.event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'SYMP-2026' });
    expect(dupUpdate.status).toBe(409);
  });

  it('lists only upcoming events in GET /api/events ordered chronologically', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-001',
        name: 'Past Gala',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: pastIso(2),
        ticketPrice: 40,
        seatsAvailable: 20,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-020',
        name: 'Later Event',
        venue: 'North Hall',
        category: 'conference',
        dateTime: futureIso(20),
        ticketPrice: 150,
        seatsAvailable: 100,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-005',
        name: 'Sooner Event',
        venue: 'South Hall',
        category: 'sports',
        dateTime: futureIso(5),
        ticketPrice: 90,
        seatsAvailable: 50,
      });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.events).toHaveLength(2);
    expect(listRes.body.events[0].eventCode).toBe('FUT-005');
    expect(listRes.body.events[1].eventCode).toBe('FUT-020');
  });

  it('supports searching events by name, venue, category, date range, and price range', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-1',
        name: 'Chamber Strings Night',
        venue: 'Philharmonic Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 60,
        seatsAvailable: 40,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-2',
        name: 'Architecture Keynote',
        venue: 'Civic Forum',
        category: 'conference',
        dateTime: futureIso(15),
        ticketPrice: 220,
        seatsAvailable: 150,
      });

    const byCat = await request(app)
      .get('/api/events/search?category=concert')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCat.status).toBe(200);
    expect(byCat.body.events).toHaveLength(1);
    expect(byCat.body.events[0].eventCode).toBe('SRCH-1');

    const byPrice = await request(app)
      .get('/api/events/search?minPrice=100&maxPrice=250')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPrice.body.events).toHaveLength(1);
    expect(byPrice.body.events[0].eventCode).toBe('SRCH-2');

    const byVenue = await request(app)
      .get('/api/events/search?venue=Civic')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.body.events).toHaveLength(1);
    expect(byVenue.body.events[0].eventCode).toBe('SRCH-2');

    const byDateRange = await request(app)
      .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(20))}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateRange.body.events).toHaveLength(1);
    expect(byDateRange.body.events[0].eventCode).toBe('SRCH-2');
  });

  it('allows admin to update, add seats, and delete an event with validation', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'ADM-1',
        name: 'Original Title',
        venue: 'Main Stage',
        category: 'theatre',
        dateTime: futureIso(8),
        ticketPrice: 55,
        seatsAvailable: 20,
      });
    const eventId = created.body.event.id;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Revised Title', ticketPrice: 70 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe('Revised Title');
    expect(updated.body.event.ticketPrice).toBe(70);

    const badSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 2.5 });
    expect(badSeats.status).toBe(400);

    const addedSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addedSeats.status).toBe(200);
    expect(addedSeats.body.event.seatsAvailable).toBe(70);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);

    const listAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listAfter.body.events).toHaveLength(0);
  });

  it('retrieves a single event by ID for authenticated users and validates missing/malformed IDs', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'ONE-101',
        name: 'Solo Cello Recital',
        venue: 'Cloister Hall',
        category: 'concert',
        dateTime: futureIso(6),
        ticketPrice: 80,
        seatsAvailable: 35,
      });
    const eventId = created.body.event.id;

    expect((await request(app).get(`/api/events/${eventId}`)).status).toBe(401);

    const fetched = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.event.eventCode).toBe('ONE-101');

    const missing = await request(app)
      .get('/api/events/99999')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missing.status).toBe(404);

    const invalid = await request(app)
      .get('/api/events/not-valid')
      .set('Authorization', `Bearer ${userToken}`);
    expect(invalid.status).toBe(400);
  });
});
