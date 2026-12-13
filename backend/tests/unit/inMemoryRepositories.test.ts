import { describe, it, expect } from 'vitest';
import {
  InMemoryBookingRepository,
  InMemoryEventRepository,
  InMemoryUserRepository,
  seedInMemoryRepositories,
} from '../../src/repositories/memory/inMemoryRepositories.js';
import { ConflictError } from '../../src/domain/errors.js';

describe('InMemoryRepositories', () => {
  it('seeds demo users and events idempotently with valid credentials', async () => {
    const userRepo = new InMemoryUserRepository();
    const eventRepo = new InMemoryEventRepository();
    await seedInMemoryRepositories(userRepo, eventRepo);

    const admin = await userRepo.findByEmail('ADMIN@stagepass.dev');
    const member = await userRepo.findByEmail('Hiral@stagepass.dev');
    expect(admin?.role).toBe('ADMIN');
    expect(member?.role).toBe('USER');

    const allEvents = await eventRepo.listAll();
    expect(allEvents.length).toBeGreaterThanOrEqual(6);
  });

  it('enforces seat availability and restores seats on cancellation', async () => {
    const eventRepo = new InMemoryEventRepository();
    const bookingRepo = new InMemoryBookingRepository(eventRepo);
    const future = new Date(Date.now() + 86_400_000);

    const event = await eventRepo.create({
      code: 'MEM-101',
      name: 'Memory Test Concert',
      venue: 'Test Arena',
      category: 'concert',
      startsAt: future,
      ticketPrice: 50,
      seatsAvailable: 5,
    });

    const booking = await bookingRepo.createAndDecrementSeats({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
      totalPrice: 150,
      bookedAt: new Date(),
      now: new Date(),
    });

    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(2);
    expect(await eventRepo.hasBookings(event.id)).toBe(true);

    await expect(
      bookingRepo.createAndDecrementSeats({
        userId: 'user-2',
        eventId: event.id,
        tickets: 3,
        totalPrice: 150,
        bookedAt: new Date(),
        now: new Date(),
      }),
    ).rejects.toThrow(ConflictError);

    const cancelled = await bookingRepo.cancelAndRestoreSeats(booking.id, event.id, 3);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(5);
  });
});
