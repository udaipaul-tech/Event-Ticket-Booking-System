import type { Request, Response } from 'express';
import { createApp } from '../src/server/app.js';
import { createPostgresDatabase } from '../src/server/db/postgresDatabase.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured for the Vercel deployment.');
}

const app = createPostgresDatabase().then((database) =>
  createApp(database, { jwtSecret: process.env.JWT_SECRET })
);

export default async function handler(req: Request, res: Response): Promise<void> {
  const expressApp = await app;
  expressApp(req, res);
}
