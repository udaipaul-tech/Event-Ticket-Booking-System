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

describe('Bookings & Cancellation Business Rules API', () => {
  let tmpDir: string;
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userOneToken: string;
  let userTwoToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-bookings-test-'));
    db = createDatabase(path.join(tmpDir, 'test.db'), { seedDemoEvents: false });
    app = createApp(db);

    const adminRes = await request(app).post('/api/auth/setup-admin').send({
      name: 'Box Office Admin',
      email: 'admin@meridian.org',
      password: 'AdminPassword1!',
    });
    adminToken = adminRes.body.token;

    const u1 = await request(app).post('/api/auth/register').send({
      name: 'Patron One',
      email: 'one@example.com',
      password: 'Password123!',
    });
    userOneToken = u1.body.token;

    const u2 = await request(app).post('/api/auth/register').send({
      name: 'Patron Two',
      email: 'two@example.com',
      password: 'Password123!',
    });
    userTwoToken = u2.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function createTestEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-100',
        name: 'Philharmonic Gala',
        venue: 'Main Hall',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 85.5,
        seatsAvailable: 10,
        ...overrides,
      });
    return res.body.event;
  }

  it('books tickets, decrements available seats, and captures ticketPrice snapshot at booking time', async () => {
    const event = await createTestEvent();

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking).toMatchObject({
      eventId: event.id,
      tickets: 3,
      totalPrice: 256.5,
      status: 'confirmed',
    });
    expect(bookRes.body.booking.bookedAt).toBeTypeOf('string');
    expect(bookRes.body.event.seatsAvailable).toBe(7);

    // Admin later changes ticket price — historical booking totalPrice must remain 256.5
    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 150 });

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0].totalPrice).toBe(256.5);
    expect(myBookings.body.bookings[0].eventCode).toBe('BOOK-100');
  });

  it('rejects non-whole, zero, negative, or over-capacity ticket counts without modifying seatsAvailable', async () => {
    const event = await createTestEvent({ seatsAvailable: 5 });

    for (const invalidTickets of [0, -2, 1.5, 'abc', 6]) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: invalidTickets });
      expect(res.status).toBe(400);
    }

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(listRes.body.events[0].seatsAvailable).toBe(5);
  });

  it('allows only one booking when concurrent requests compete for the final seat', async () => {
    const event = await createTestEvent({ seatsAvailable: 1 });

    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 1 }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 400]);

    const bookings = await Promise.all([
      request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userOneToken}`),
      request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userTwoToken}`),
    ]);
    expect(bookings.flatMap((response) => response.body.bookings)).toHaveLength(1);

    const events = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(events.body.events[0].seatsAvailable).toBe(0);
  });

  it('rejects booking tickets for an event whose date and time have passed', async () => {
    const pastEvent = await createTestEvent({
      eventCode: 'OLD-1',
      dateTime: pastIso(1),
      seatsAvailable: 20,
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past/i);
  });

  it('allows only the booking owner to cancel, restores seats, and prevents double cancellation', async () => {
    const event = await createTestEvent({ seatsAvailable: 12 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    // Another user cannot cancel userOne's booking
    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(forbiddenCancel.status).toBe(403);

    // Owner cancels successfully
    const ownerCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(ownerCancel.status).toBe(200);
    expect(ownerCancel.body.booking.status).toBe('cancelled');
    expect(ownerCancel.body.event.seatsAvailable).toBe(12);

    // Double cancellation must be rejected and seats must stay at 12
    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(doubleCancel.status).toBe(400);
    expect(doubleCancel.body.error).toMatch(/already cancelled/i);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(eventsAfter.body.events[0].seatsAvailable).toBe(12);
  });

  it('forbids cancelling a booking after the event has already started', async () => {
    // Create upcoming event, book ticket, then move event dateTime into the past via admin update
    const event = await createTestEvent({ eventCode: 'SOON-1', seatsAvailable: 10 });
    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dateTime: pastIso(1) });

    const lateCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(lateCancel.status).toBe(400);
    expect(lateCancel.body.error).toMatch(/already started/i);
  });
});
