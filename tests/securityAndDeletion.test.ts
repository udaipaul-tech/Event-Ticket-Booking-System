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

describe('Safe Event Deletion, Security Headers & Rate Limiting', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-sec-test-'));
    db = createDatabase(path.join(tmpDir, 'test.db'), { seedDemoEvents: false });
    app = createApp(db, {
      authRateLimit: { maxRequests: 5, windowMs: 60_000 },
    });

    const adminRes = await request(app).post('/api/auth/setup-admin').send({
      name: 'Admin Curator',
      email: 'admin@meridian.org',
      password: 'AdminPassword1!',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Patron One',
      email: 'patron@example.com',
      password: 'PatronPassword1!',
    });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('blocks deleting an event with confirmed bookings (409) and allows deletion after cancellation', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SAFE-DEL-1',
        name: 'Protected Symphony',
        venue: 'Main Hall',
        category: 'concert',
        dateTime: futureIso(12),
        ticketPrice: 90,
        seatsAvailable: 50,
      });
    const eventId = createRes.body.event.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.booking.id;

    // Must block deletion while confirmed booking exists
    const blockedDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error).toMatch(/confirmed booking/i);

    // Cancel the booking
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);

    // Now event has 0 confirmed bookings, so deletion succeeds
    const allowedDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowedDelete.status).toBe(200);
  });

  it('sets hardened HTTP security headers without breaking iframe previews', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['x-xss-protection']).toBe('0');
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-frame-options']).toBeUndefined();
  });

  it('enforces rate limiting on authentication routes with 429 and Retry-After header', async () => {
    // 2 auth calls already occurred in beforeEach? Actually authRateLimit applies to /api/auth/login & /api/auth/register
    // Make requests until 429 triggers
    let lastRes: request.Response | null = null;
    for (let i = 0; i < 6; i++) {
      lastRes = await request(app).post('/api/auth/login').send({
        email: 'patron@example.com',
        password: 'WrongPassword!',
      });
      if (lastRes.status === 429) break;
    }

    expect(lastRes).not.toBeNull();
    expect(lastRes!.status).toBe(429);
    expect(lastRes!.headers['retry-after']).toBeDefined();
    expect(lastRes!.body.error).toMatch(/too many/i);
  });
});
