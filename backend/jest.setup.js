// This file runs before each test file (setupFiles).
// We set DATABASE_URL here so Prisma picks up the test DB.
// Because setupFiles run before module imports are evaluated in each worker,
// this ensures the Prisma singleton connects to test.db, not dev.db.
process.env.DATABASE_URL = 'file:./prisma/test.db';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.PORT = '5001';
process.env.NODE_ENV = 'test';
