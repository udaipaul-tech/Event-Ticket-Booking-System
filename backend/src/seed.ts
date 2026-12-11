/**
 * Database seeder — creates one admin user and several sample events.
 * Run with: npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ticketbooking.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@ticketbooking.com',
      password: adminPassword,
      role: 'admin',
    },
  });
  console.log(`✅ Admin user created: ${admin.email}`);

  // Create regular user
  const userPassword = await bcrypt.hash('user123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'user@ticketbooking.com' },
    update: {},
    create: {
      name: 'John Doe',
      email: 'user@ticketbooking.com',
      password: userPassword,
      role: 'user',
    },
  });
  console.log(`✅ Regular user created: ${user.email}`);

  // Create sample events
  const events = [
    {
      eventCode: 'ROCK-2027-01',
      name: 'The Rolling Thunder Tour',
      venue: 'Madison Square Garden, New York',
      category: 'concert',
      dateTime: new Date('2027-03-15T20:00:00Z'),
      ticketPrice: 150,
      seatsAvailable: 500,
    },
    {
      eventCode: 'TECH-2027-02',
      name: 'Global Tech Summit 2027',
      venue: 'Moscone Center, San Francisco',
      category: 'conference',
      dateTime: new Date('2027-04-10T09:00:00Z'),
      ticketPrice: 299,
      seatsAvailable: 1000,
    },
    {
      eventCode: 'NFL-2027-03',
      name: 'Championship Finals',
      venue: 'SoFi Stadium, Los Angeles',
      category: 'sports',
      dateTime: new Date('2027-05-20T18:30:00Z'),
      ticketPrice: 200,
      seatsAvailable: 2000,
    },
    {
      eventCode: 'THTR-2027-04',
      name: 'Hamilton — Broadway Revival',
      venue: 'Richard Rodgers Theatre, New York',
      category: 'theatre',
      dateTime: new Date('2027-06-05T19:00:00Z'),
      ticketPrice: 180,
      seatsAvailable: 300,
    },
    {
      eventCode: 'JAZZ-2027-05',
      name: 'New Orleans Jazz Festival',
      venue: 'Fair Grounds Race Course, New Orleans',
      category: 'concert',
      dateTime: new Date('2027-04-25T14:00:00Z'),
      ticketPrice: 75,
      seatsAvailable: 800,
    },
    {
      eventCode: 'AI-2027-06',
      name: 'AI & Machine Learning Conference',
      venue: 'ExCeL London, UK',
      category: 'conference',
      dateTime: new Date('2027-07-12T09:00:00Z'),
      ticketPrice: 350,
      seatsAvailable: 600,
    },
  ];

  for (const eventData of events) {
    await prisma.event.upsert({
      where: { eventCode: eventData.eventCode },
      update: {},
      create: eventData,
    });
    console.log(`✅ Event created: ${eventData.name}`);
  }

  console.log('\n🎉 Seeding complete!');
  console.log('Admin login → email: admin@ticketbooking.com | password: admin123');
  console.log('User login  → email: user@ticketbooking.com  | password: user123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
