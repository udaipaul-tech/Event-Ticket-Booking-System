/**
 * TDD: Booking API Tests
 * Covers all booking business rules: ticket count, past events,
 * cancellation ownership, double-cancel prevention, seat restoration.
 */
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../app';

const AUTH = '/api/auth';
const EVENTS = '/api/events';
const BOOKINGS = '/api/bookings';

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

// Helper: clean DB, create users, return tokens
async function setupUsers() {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  await request(app)
    .post(`${AUTH}/register`)
    .send({ name: 'User One', email: 'user1@test.com', password: 'pass123' });
  const user1Login = await request(app)
    .post(`${AUTH}/login`)
    .send({ email: 'user1@test.com', password: 'pass123' });

  await request(app)
    .post(`${AUTH}/register`)
    .send({ name: 'User Two', email: 'user2@test.com', password: 'pass123' });
  const user2Login = await request(app)
    .post(`${AUTH}/login`)
    .send({ email: 'user2@test.com', password: 'pass123' });

  await request(app)
    .post(`${AUTH}/register`)
    .send({ name: 'Admin', email: 'admin@test.com', password: 'pass123' });
  await prisma.user.update({ where: { email: 'admin@test.com' }, data: { role: 'admin' } });
  const adminLogin = await request(app)
    .post(`${AUTH}/login`)
    .send({ email: 'admin@test.com', password: 'pass123' });

  return {
    userToken: user1Login.body.token as string,
    user2Token: user2Login.body.token as string,
    adminToken: adminLogin.body.token as string,
  };
}

const futureDate = (daysAhead = 7) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

async function createEvent(adminToken: string, overrides = {}) {
  const res = await request(app)
    .post(EVENTS)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      eventCode: `EVT-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'concert',
      dateTime: futureDate(),
      ticketPrice: 100,
      seatsAvailable: 10,
      ...overrides,
    });
  return res.body;
}

describe('POST /api/events/:id/book', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    ({ userToken, adminToken } = await setupUsers());
  });

  it('books tickets and reduces seat count', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const res = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(3);
    expect(res.body.totalPrice).toBe(300);
    expect(res.body.status).toBe('confirmed');

    // Verify seats decreased
    const eventRes = await request(app)
      .get(EVENTS)
      .set('Authorization', `Bearer ${userToken}`);
    const updated = eventRes.body.find((e: { id: number }) => e.id === event.id);
    expect(updated.seatsAvailable).toBe(7);
  });

  it('rejects booking with 0 tickets', async () => {
    const event = await createEvent(adminToken);
    const res = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/at least 1/i);
  });

  it('rejects booking with fractional ticket count', async () => {
    const event = await createEvent(adminToken);
    const res = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 });

    expect(res.status).toBe(400);
  });

  it('rejects booking more tickets than available seats', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 5 });

    const res = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/available/i);
  });

  it('does not change seat count on a rejected booking', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 5 });

    await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 10 }); // should fail

    const listRes = await request(app)
      .get(EVENTS)
      .set('Authorization', `Bearer ${userToken}`);
    const unchanged = listRes.body.find((e: { id: number }) => e.id === event.id);
    expect(unchanged.seatsAvailable).toBe(5); // seats unchanged
  });

  it('rejects booking for a past event', async () => {
    const pastEvent = await prisma.event.create({
      data: {
        eventCode: `PAST-${Date.now()}`,
        name: 'Past Event',
        venue: 'Old Arena',
        category: 'concert',
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });

    const res = await request(app)
      .post(`${EVENTS}/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past/i);
  });

  it('stores totalPrice as ticketPrice × tickets at time of booking', async () => {
    const event = await createEvent(adminToken, { ticketPrice: 75, seatsAvailable: 10 });

    const res = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(300); // 75 * 4
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the logged-in user\'s bookings', async () => {
    const { userToken, adminToken } = await setupUsers();
    const event = await createEvent(adminToken);

    await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    const res = await request(app)
      .get(`${BOOKINGS}/me`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].event.id).toBe(event.id);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and returns seats', async () => {
    const { userToken, adminToken } = await setupUsers();
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    const cancelRes = await request(app)
      .post(`${BOOKINGS}/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    // Verify seats restored
    const listRes = await request(app)
      .get(EVENTS)
      .set('Authorization', `Bearer ${userToken}`);
    const restored = listRes.body.find((e: { id: number }) => e.id === event.id);
    expect(restored.seatsAvailable).toBe(10);
  });

  it('prevents cancellation by a different user', async () => {
    const { userToken, user2Token, adminToken } = await setupUsers();
    const event = await createEvent(adminToken);
    const bookRes = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    const res = await request(app)
      .post(`${BOOKINGS}/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/own/i);
  });

  it('prevents cancelling a booking twice', async () => {
    const { userToken, adminToken } = await setupUsers();
    const event = await createEvent(adminToken);
    const bookRes = await request(app)
      .post(`${EVENTS}/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    const bookingId = bookRes.body.id;

    await request(app)
      .post(`${BOOKINGS}/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const res = await request(app)
      .post(`${BOOKINGS}/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already cancelled/i);
  });
});
