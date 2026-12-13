import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const userPasswordHash = await bcrypt.hash('User1234!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@stagepass.dev' },
    update: {},
    create: {
      name: 'StagePass Admin',
      email: 'admin@stagepass.dev',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'Hiral@stagepass.dev' },
    update: {},
    create: {
      name: 'Hiral Parmar',
      email: 'Hiral@stagepass.dev',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      code: 'CON-2027-01',
      name: 'Indie Horizon Live',
      venue: 'Riverfront Amphitheatre, Ahmedabad',
      category: 'concert',
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('49.00'),
      seatsAvailable: 120,
    },
    {
      code: 'TECH-2027-02',
      name: 'Software Craftsmanship Summit',
      venue: 'Convention Center Hall A, Pune',
      category: 'conference',
      startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('89.00'),
      seatsAvailable: 75,
    },
    {
      code: 'SPT-2027-03',
      name: 'Premier T20 Night Clash',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      startsAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('65.00'),
      seatsAvailable: 250,
    },
    {
      code: 'THT-2027-04',
      name: 'The Glass Menagerie',
      venue: 'Tagore Memorial Theatre',
      category: 'theatre',
      startsAt: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('35.00'),
      seatsAvailable: 45,
    },
    {
      code: 'CON-2027-05',
      name: 'Midnight Jazz Quartet',
      venue: 'Blue Note Lounge, Mumbai',
      category: 'concert',
      startsAt: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('55.00'),
      seatsAvailable: 6,
    },
    {
      code: 'TECH-2027-06',
      name: 'AI & TDD Hands-On Workshop',
      venue: 'Innovation Hub, Bengaluru',
      category: 'conference',
      startsAt: new Date(Date.now() + 42 * 24 * 60 * 60 * 1000),
      ticketPrice: new Prisma.Decimal('29.00'),
      seatsAvailable: 0,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: event,
    });
  }

  console.log('Database seeded with demo admin, demo user, and sample events.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
