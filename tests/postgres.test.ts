import { PGlite } from '@electric-sql/pglite';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app';
import { initializePostgresDatabase } from '../src/server/db/postgresDatabase';
import type { AppDatabase, SqlExecutor, SqlQueryResult } from '../src/server/db/sqlDatabase';

function createPgliteDatabase(client: PGlite): AppDatabase {
  const executor: SqlExecutor = {
    async query<Row>(
      sql: string,
      params: readonly unknown[] = []
    ): Promise<SqlQueryResult<Row>> {
      let index = 0;
      const postgresSql = sql.replace(/\?/g, () => `$${++index}`);
      const result = await client.query(postgresSql, [...params]);
      return {
        rows: result.rows as Row[],
        rowCount: result.affectedRows ?? result.rows.length,
      };
    },
  };

  return {
    ...executor,
    async transaction<Result>(work: (tx: SqlExecutor) => Promise<Result>): Promise<Result> {
      await executor.query('BEGIN');
      try {
        const result = await work(executor);
        await executor.query('COMMIT');
        return result;
      } catch (error) {
        await executor.query('ROLLBACK');
        throw error;
      }
    },
    close: () => client.close(),
  };
}

describe('PostgreSQL database integration', () => {
  let client: PGlite;

  beforeEach(async () => {
    client = new PGlite();
  });

  afterEach(async () => {
    await client.close();
  });

  it('initializes the schema and preserves event inventory through booking and cancellation', async () => {
    const database = createPgliteDatabase(client);
    await initializePostgresDatabase(database);
    const app = createApp(database, { jwtSecret: 'postgres-integration-test-secret' });

    const adminResponse = await request(app).post('/api/auth/setup-admin').send({
      name: 'Test Admin',
      email: 'admin@example.com',
      password: 'secure-password',
    });
    expect(adminResponse.status).toBe(201);
    const adminToken = adminResponse.body.token as string;

    const eventResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PG-TEST-1',
        name: 'Postgres Test Event',
        venue: 'Database Hall',
        category: 'concert',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 40,
        seatsAvailable: 2,
      });
    expect(eventResponse.status).toBe(201);
    const eventId = eventResponse.body.event.id as number;

    const duplicateResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'pg-test-1',
        name: 'Duplicate Event',
        venue: 'Database Hall',
        category: 'concert',
        dateTime: new Date(Date.now() + 172_800_000).toISOString(),
        ticketPrice: 40,
        seatsAvailable: 2,
      });
    expect(duplicateResponse.status).toBe(409);

    const patronResponse = await request(app).post('/api/auth/register').send({
      name: 'Test Patron',
      email: 'patron@example.com',
      password: 'secure-password',
    });
    expect(patronResponse.status).toBe(201);

    const patronToken = patronResponse.body.token as string;
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ tickets: 2 });
    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.booking.totalPrice).toBe(80);

    const cancellationResponse = await request(app)
      .post(`/api/bookings/${bookingResponse.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${patronToken}`);
    expect(cancellationResponse.status).toBe(200);
    expect(cancellationResponse.body.event.seatsAvailable).toBe(2);

    const oneSeatEventResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PG-RACE-1',
        name: 'Concurrent Checkout Event',
        venue: 'Database Hall',
        category: 'concert',
        dateTime: new Date(Date.now() + 259_200_000).toISOString(),
        ticketPrice: 55,
        seatsAvailable: 1,
      });
    expect(oneSeatEventResponse.status).toBe(201);

    const attempts = await Promise.all([
      request(app)
        .post(`/api/events/${oneSeatEventResponse.body.event.id}/book`)
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${oneSeatEventResponse.body.event.id}/book`)
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ tickets: 1 }),
    ]);
    expect(attempts.map((response) => response.status).sort()).toEqual([201, 400]);
  }, 15_000);
});
