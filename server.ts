import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createDatabase } from './src/server/db/database';
import { createApp } from './src/server/app';

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const dbPath = process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'meridian.db');
  const db = createDatabase(dbPath, { seedDemoEvents: true });
  const app = createApp(db);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Meridian Box Office listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start Meridian Box Office server:', error);
  process.exit(1);
});
