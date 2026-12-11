/**
 * TDD: Auth Service Tests
 * Written BEFORE implementation to drive design.
 * Red → Green → Refactor cycle.
 */
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../app';

const BASE = '/api/auth';
const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

// Clean DB before each test for full isolation
beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

describe('POST /api/auth/register', () => {
  it('registers a new user and returns a token', async () => {
    const res = await request(app).post(`${BASE}/register`).send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.role).toBe('user');
    // Password must never be returned
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects registration with a duplicate email', async () => {
    await request(app).post(`${BASE}/register`).send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app).post(`${BASE}/register`).send({
      name: 'Alice Again',
      email: 'alice@example.com',
      password: 'different',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it('rejects registration with missing fields', async () => {
    const res = await request(app).post(`${BASE}/register`).send({
      email: 'nope@example.com',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post(`${BASE}/register`).send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'securepass',
    });
  });

  it('logs in with correct credentials and returns a token', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email: 'bob@example.com',
      password: 'securepass',
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('bob@example.com');
  });

  it('rejects login with wrong password', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email: 'bob@example.com',
      password: 'wrongpassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  it('rejects login with non-existent email', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email: 'ghost@example.com',
      password: 'anypass',
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });
});
