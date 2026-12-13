import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';
import { PrismaUserRepository } from './repositories/prisma/prismaUserRepository.js';
import { PrismaEventRepository } from './repositories/prisma/prismaEventRepository.js';
import { PrismaBookingRepository } from './repositories/prisma/prismaBookingRepository.js';

function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = getRequiredEnv('JWT_SECRET');
getRequiredEnv('DATABASE_URL');

const prisma = new PrismaClient();
const userRepo = new PrismaUserRepository(prisma);
const eventRepo = new PrismaEventRepository(prisma);
const bookingRepo = new PrismaBookingRepository(prisma);

const authService = new AuthService(userRepo, jwtSecret);
const eventService = new EventService(eventRepo);
const bookingService = new BookingService(bookingRepo, eventRepo);

const app = createApp({
  authService,
  eventService,
  bookingService,
  jwtSecret,
});

const server = app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port}`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
