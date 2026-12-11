import app from './app';
import prisma from './utils/prisma';

const PORT = process.env.PORT || 5000;

async function main() {
  try {
    // Verify database connection on startup
    await prisma.$connect();
    console.log('✅ Database connected');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

main();
