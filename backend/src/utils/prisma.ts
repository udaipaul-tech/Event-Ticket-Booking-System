import { PrismaClient } from '@prisma/client';

/**
 * Singleton Prisma client instance.
 * In test mode a fresh client is created each time the module is loaded
 * so Jest's module isolation keeps the correct DATABASE_URL.
 * In development the global singleton prevents hot-reload from leaking connections.
 */
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma =
  process.env.NODE_ENV === 'test'
    ? createPrismaClient()
    : globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
