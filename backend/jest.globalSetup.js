/**
 * Jest globalSetup — runs once before all test suites in a fresh Node process.
 * Sets DATABASE_URL so every Prisma client created during tests uses test.db.
 */
module.exports = async function () {
  process.env.DATABASE_URL = 'file:./prisma/test.db';
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  process.env.NODE_ENV = 'test';
  process.env.PORT = '5001';
};
