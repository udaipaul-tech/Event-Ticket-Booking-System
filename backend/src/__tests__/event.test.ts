/**
 * TDD: Event API Tests
 * Business rules validated here before controller/service implementation.
 */
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../app';

const AUTH = '/api/auth';
const EVENTS = '/api/events';

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

// Helper: clean DB, create users, return tokens
async function setupUsers() {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  // Register user
  await request(app).post(`${AUTH}/register`).send({
    name: 'Regular User',
    email: 'user@test.com',
    password: 'testpass123',
  });
  const userLogin = await request(app)
    .post(`${AUTH}/login`)
    .send({ email: 'user@test.com', password: 'testpass123' });

  // Register admin
  await request(app).post(`${AUTH}/register`).send({
    name: 'Admin User',
    email: 'admin@test.com',
    password: 'testpass123',
  });
  await prisma.user.update({ where: { email: 'admin@test.com' }, data: { role: 'admin' } });
  const adminLogin = await request(app)
    .post(`${AUTH}/login`)
    .send({ email: 'admin@test.com', password: 'testpass123' });

  return {
    userToken: userLogin.body.token as string,
    adminToken: adminLogin.body.token as string,
  };
}

const futureDate = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const sampleEvent = () => ({
  eventCode: `EVT-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  name: 'Rock Concert',
  venue: 'Madison Square Garden',
  category: 'concert',
  dateTime: futureDate(),
  ticketPrice: 150,
  seatsAvailable: 100,
});

describe('POST /api/events (Admin only)', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    ({ userToken, adminToken } = await setupUsers());
  });

  it('admin can create an event', async () => {
    const res = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Rock Concert');
    expect(res.body.eventCode).toBeDefined();
  });

  it('regular user cannot create an event', async () => {
    const res = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent());

    expect(res.status).toBe(403);
  });

  it('rejects duplicate event code', async () => {
    const payload = sampleEvent();
    await request(app).post(EVENTS).set('Authorization', `Bearer ${adminToken}`).send(payload);

    const res = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already in use/i);
  });

  it('rejects an invalid category', async () => {
    const res = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent(), category: 'carnival' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/category/i);
  });

  it('rejects request without authentication', async () => {
    const res = await request(app).post(EVENTS).send(sampleEvent());
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    ({ userToken, adminToken } = await setupUsers());
    await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());
  });

  it('returns a list of upcoming events', async () => {
    const res = await request(app).get(EVENTS).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /api/events/search', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    ({ userToken, adminToken } = await setupUsers());

    await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...sampleEvent(),
        eventCode: `JAZZ-${Date.now()}`,
        name: 'Jazz Night',
        category: 'concert',
        ticketPrice: 50,
      });
    await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...sampleEvent(),
        eventCode: `CONF-${Date.now()}`,
        name: 'Tech Conference',
        category: 'conference',
        ticketPrice: 200,
      });
  });

  it('filters by category', async () => {
    const res = await request(app)
      .get(`${EVENTS}/search?category=concert`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.every((e: { category: string }) => e.category === 'concert')).toBe(true);
  });

  it('filters by name (partial match)', async () => {
    const res = await request(app)
      .get(`${EVENTS}/search?name=Jazz`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.some((e: { name: string }) => e.name.includes('Jazz'))).toBe(true);
  });

  it('filters by price range', async () => {
    const res = await request(app)
      .get(`${EVENTS}/search?priceMin=100&priceMax=300`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(
      res.body.every((e: { ticketPrice: number }) => e.ticketPrice >= 100 && e.ticketPrice <= 300)
    ).toBe(true);
  });
});

describe('PUT /api/events/:id (Admin only)', () => {
  let adminToken: string;

  beforeEach(async () => {
    ({ adminToken } = await setupUsers());
  });

  it('admin can update an event', async () => {
    const created = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    const res = await request(app)
      .put(`${EVENTS}/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Concert' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Updated Concert');
  });

  it('rejects update with duplicate event code', async () => {
    const e1 = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    const e2 = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent(), eventCode: `EVT-OTHER-${Date.now()}` });

    const res = await request(app)
      .put(`${EVENTS}/${e2.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: e1.body.eventCode });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already in use/i);
  });
});

describe('DELETE /api/events/:id (Admin only)', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    ({ userToken, adminToken } = await setupUsers());
  });

  it('admin can delete an event', async () => {
    const created = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    const res = await request(app)
      .delete(`${EVENTS}/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it('regular user cannot delete an event', async () => {
    const created = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    const res = await request(app)
      .delete(`${EVENTS}/${created.body.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats (Admin only)', () => {
  let adminToken: string;

  beforeEach(async () => {
    ({ adminToken } = await setupUsers());
  });

  it('admin can add seats', async () => {
    const created = await request(app)
      .post(EVENTS)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent(), seatsAvailable: 50 });

    const res = await request(app)
      .post(`${EVENTS}/${created.body.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(75);
  });
});
