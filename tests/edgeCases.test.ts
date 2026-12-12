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

describe('API Hardening & Edge Cases', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-edge-test-'));
    db = createDatabase(path.join(tmpDir, 'test.db'), { seedDemoEvents: false });
    app = createApp(db);

    const adminRes = await request(app).post('/api/auth/setup-admin').send({
      name: 'Curator Admin',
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

  it('returns structured JSON 404 for unknown /api/* routes', async () => {
    const res = await request(app).get('/api/non-existent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'API endpoint not found.' });
  });

  it('escapes SQL LIKE wildcard characters in event search queries', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'WILD-1',
        name: '100% Pure Acoustic',
        venue: 'Hall A',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 20,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'WILD-2',
        name: 'Regular Chamber Concert',
        venue: 'Hall B',
        category: 'concert',
        dateTime: futureIso(6),
        ticketPrice: 60,
        seatsAvailable: 20,
      });

    const res = await request(app)
      .get('/api/events/search?name=%25')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].eventCode).toBe('WILD-1');
  });

  it('rejects coerced boolean or empty-string values in event creation and add-seats', async () => {
    const emptySeatsRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'VAL-1',
        name: 'Validation Check',
        venue: 'Main Stage',
        category: 'theatre',
        dateTime: futureIso(5),
        ticketPrice: '',
        seatsAvailable: '',
      });
    expect(emptySeatsRes.status).toBe(400);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'VAL-2',
        name: 'Valid Event',
        venue: 'Main Stage',
        category: 'theatre',
        dateTime: futureIso(5),
        ticketPrice: 45,
        seatsAvailable: 30,
      });
    expect(created.status).toBe(201);

    const boolAddSeats = await request(app)
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: true });
    expect(boolAddSeats.status).toBe(400);
  });

  it('returns 400 for malformed IDs and 404 for missing event or booking records', async () => {
    const badEventBook = await request(app)
      .post('/api/events/not-a-number/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(badEventBook.status).toBe(400);

    const missingEventBook = await request(app)
      .post('/api/events/9999/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(missingEventBook.status).toBe(404);

    const missingBookingCancel = await request(app)
      .post('/api/bookings/9999/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missingBookingCancel.status).toBe(404);
  });
});
