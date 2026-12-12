import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type Database from 'better-sqlite3';
import { createDatabase } from '../src/server/db/database';
import { createApp } from '../src/server/app';

describe('Authentication & Admin Bootstrap API', () => {
  let tmpDir: string;
  let dbPath: string;
  let db: Database.Database;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-auth-test-'));
    dbPath = path.join(tmpDir, 'test.db');
    db = createDatabase(dbPath, { seedDemoEvents: false });
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('registers a standard user and returns a JWT token without exposing password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('ignores client-supplied role=admin on public registration to prevent privilege escalation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Eve Attacker',
      email: 'eve@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Two',
      email: 'ADA@example.com',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error).toMatch(/already exists/i);
  });

  it('logs in an existing user and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Compiler123!',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'Compiler123!',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.token).toBeTypeOf('string');
    expect(goodRes.body.user.email).toBe('grace@example.com');
  });

  it('allows one-time first-run admin setup and locks afterwards', async () => {
    const statusBefore = await request(app).get('/api/auth/admin-status');
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.hasAdmin).toBe(false);

    const setupRes = await request(app).post('/api/auth/setup-admin').send({
      name: 'Chief Curator',
      email: 'curator@meridian.org',
      password: 'CuratorStrongPassword1!',
    });
    expect(setupRes.status).toBe(201);
    expect(setupRes.body.user.role).toBe('admin');
    expect(setupRes.body.token).toBeTypeOf('string');

    const statusAfter = await request(app).get('/api/auth/admin-status');
    expect(statusAfter.body.hasAdmin).toBe(true);

    const secondSetup = await request(app).post('/api/auth/setup-admin').send({
      name: 'Second Admin',
      email: 'second@meridian.org',
      password: 'AnotherPassword1!',
    });
    expect(secondSetup.status).toBe(403);
  });

  it('protects /api/auth/me with JWT Bearer token', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alan Turing',
      email: 'alan@example.com',
      password: 'EnigmaPassword1!',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('alan@example.com');
  });

  it('rejects non-empty adminCode with 403 when ADMIN_SETUP_CODE is not configured', async () => {
    const previousCode = process.env.ADMIN_SETUP_CODE;
    delete process.env.ADMIN_SETUP_CODE;
    try {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Hopeful Admin',
        email: 'hopeful@example.com',
        password: 'Password123!',
        adminCode: 'SECRET-CODE',
      });

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/not enabled/i);
    } finally {
      if (previousCode !== undefined) {
        process.env.ADMIN_SETUP_CODE = previousCode;
      }
    }
  });
});
