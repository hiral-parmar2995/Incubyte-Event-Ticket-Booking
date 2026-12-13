import { PrismaClient } from '@prisma/client';
import type { BookingRepository } from '../domain/booking.js';
import type { EventRepository } from '../domain/event.js';
import type { UserRepository } from '../domain/user.js';
import { PrismaBookingRepository } from './prisma/prismaBookingRepository.js';
import { PrismaEventRepository } from './prisma/prismaEventRepository.js';
import { PrismaUserRepository } from './prisma/prismaUserRepository.js';
import {
  InMemoryBookingRepository,
  InMemoryEventRepository,
  InMemoryUserRepository,
  seedInMemoryRepositories,
} from './memory/inMemoryRepositories.js';

export interface RepositoryBundle {
  userRepo: UserRepository;
  eventRepo: EventRepository;
  bookingRepo: BookingRepository;
  mode: 'postgres' | 'memory';
  disconnect: () => Promise<void>;
}

/**
 * Selects PostgreSQL (Prisma) when DATABASE_URL is reachable, otherwise falls back
 * gracefully to seeded in-memory repositories implementing the same domain contracts.
 */
export async function createRepositoryBundle(): Promise<RepositoryBundle> {
  const isProduction = process.env.NODE_ENV === 'production';

  if (process.env.DATABASE_URL) {
    try {
      const prisma = new PrismaClient();
      await prisma.$connect();
      console.log('Connected to PostgreSQL via Prisma.');
      return {
        userRepo: new PrismaUserRepository(prisma),
        eventRepo: new PrismaEventRepository(prisma),
        bookingRepo: new PrismaBookingRepository(prisma),
        mode: 'postgres',
        disconnect: () => prisma.$disconnect(),
      };
    } catch (err) {
      if (isProduction) {
        throw err;
      }
      console.warn(
        '[StagePass] Database connection failed — falling back to seeded in-memory store:',
        err instanceof Error ? err.message : err,
      );
    }
  } else {
    if (isProduction) {
      throw new Error('DATABASE_URL must be set in production.');
    }
    console.warn('[StagePass] DATABASE_URL not set — using seeded in-memory data store');
  }

  const userRepo = new InMemoryUserRepository();
  const eventRepo = new InMemoryEventRepository();
  const bookingRepo = new InMemoryBookingRepository(eventRepo);
  await seedInMemoryRepositories(userRepo, eventRepo);

  return {
    userRepo,
    eventRepo,
    bookingRepo,
    mode: 'memory',
    disconnect: async () => {},
  };
}
