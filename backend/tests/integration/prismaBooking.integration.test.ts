import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app.js';
import { AuthService } from '../../src/services/authService.js';
import { EventService } from '../../src/services/eventService.js';
import { BookingService } from '../../src/services/bookingService.js';
import { PrismaUserRepository } from '../../src/repositories/prisma/prismaUserRepository.js';
import { PrismaEventRepository } from '../../src/repositories/prisma/prismaEventRepository.js';
import { PrismaBookingRepository } from '../../src/repositories/prisma/prismaBookingRepository.js';

const runDbTests = Boolean(process.env.DATABASE_URL) && process.env.SKIP_DB_TESTS !== '1';

describe.skipIf(!runDbTests)('PostgreSQL + Prisma full-stack API integration', () => {
  const prisma = new PrismaClient();
  const suffix = Date.now();
  const adminEmail = `itest-admin-${suffix}@example.com`;
  const userEmail = `itest-user-${suffix}@example.com`;
  const eventCode = `ITEST-${suffix}`;
  const jwtSecret = 'postgres-integration-secret';

  const userRepo = new PrismaUserRepository(prisma);
  const eventRepo = new PrismaEventRepository(prisma);
  const bookingRepo = new PrismaBookingRepository(prisma);
  const authService = new AuthService(userRepo, jwtSecret);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(bookingRepo, eventRepo);

  const app = createApp({ authService, eventService, bookingService, jwtSecret });

  let adminToken = '';
  let userToken = '';
  let createdEventId = '';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: {
        OR: [{ user: { email: { in: [adminEmail, userEmail] } } }, { event: { code: eventCode } }],
      },
    });
    await prisma.event.deleteMany({ where: { code: eventCode } });
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, userEmail] } } });
    await prisma.$disconnect();
  });

  it('persists users, events, and bookings end-to-end and prevents concurrent overselling', async () => {
    const regUser = await request(app).post('/api/auth/register').send({
      name: 'Integration User',
      email: userEmail,
      password: 'Password123!',
    });
    expect(regUser.status).toBe(201);
    userToken = regUser.body.token;

    const regAdmin = await request(app).post('/api/auth/register').send({
      name: 'Integration Admin',
      email: adminEmail,
      password: 'Password123!',
    });
    expect(regAdmin.status).toBe(201);

    await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });
    const loginAdmin = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: 'Password123!',
    });
    expect(loginAdmin.status).toBe(200);
    adminToken = loginAdmin.body.token;

    const createEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: eventCode,
        name: 'Postgres Integration Concert',
        venue: 'Main Arena',
        category: 'concert',
        startsAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 50,
        seatsAvailable: 10,
      });
    expect(createEventRes.status).toBe(201);
    createdEventId = createEventRes.body.event.id;

    // Concurrent race test: two requests each ask for 6 out of 10 seats.
    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/events/${createdEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 6 }),
      request(app)
        .post(`/api/events/${createdEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 6 }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = r1.status === 201 ? r1.body.booking : r2.body.booking;
    expect(winner.totalPrice).toBe(300);

    const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: createdEventId } });
    expect(updatedEvent.seatsAvailable).toBe(4);

    // Cancelling restores all 6 seats back to 10.
    const cancelRes = await request(app)
      .post(`/api/bookings/${winner.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('CANCELLED');

    const restoredEvent = await prisma.event.findUniqueOrThrow({ where: { id: createdEventId } });
    expect(restoredEvent.seatsAvailable).toBe(10);
  });
});
