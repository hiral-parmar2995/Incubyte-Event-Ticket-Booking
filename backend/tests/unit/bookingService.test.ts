import { describe, it, expect } from 'vitest';
import { BookingService } from '../../src/services/bookingService.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/domain/errors.js';
import { FakeEventRepository } from '../fake/fakeEventRepository.js';
import { FakeBookingRepository } from '../fake/fakeBookingRepository.js';

const NOW = new Date('2026-12-15T12:00:00.000Z');

function setup(currentNow = NOW) {
  let clockTime = new Date(currentNow);
  const events = new FakeEventRepository();
  const bookings = new FakeBookingRepository(events);
  const service = new BookingService(bookings, events, () => new Date(clockTime));
  return {
    events,
    bookings,
    service,
    setNow: (next: Date) => {
      clockTime = new Date(next);
    },
  };
}

describe('BookingService', () => {
  it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', async () => {
    const { events, service } = setup();
    const event = await events.create({
      code: 'EVT-1',
      name: 'Jazz Gala',
      venue: 'Blue Note',
      category: 'concert',
      startsAt: new Date('2027-01-10T20:00:00.000Z'),
      ticketPrice: 45.5,
      seatsAvailable: 10,
    });

    const booking = await service.bookTickets('user-1', event.id, 3);

    expect(booking.userId).toBe('user-1');
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(136.5);
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.bookedAt).toEqual(NOW);

    const updatedEvent = await events.findById(event.id);
    expect(updatedEvent?.seatsAvailable).toBe(7);

    // Updating event price later does not alter historical booking totalPrice.
    await events.update(event.id, { ticketPrice: 99 });
    const myBookings = await service.listUserBookings('user-1');
    expect(myBookings[0]?.totalPrice).toBe(136.5);
  });

  it('rejects invalid ticket counts and leaves seatsAvailable unchanged', async () => {
    const { events, service } = setup();
    const event = await events.create({
      code: 'EVT-2',
      name: 'Tech Talk',
      venue: 'Auditorium',
      category: 'conference',
      startsAt: new Date('2027-01-10T10:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 4,
    });

    await expect(service.bookTickets('user-1', event.id, 0)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('user-1', event.id, 1.5)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('user-1', event.id, 5)).rejects.toThrow(ConflictError);

    expect((await events.findById(event.id))?.seatsAvailable).toBe(4);
  });

  it('rejects booking an event whose start time has already passed', async () => {
    const { events, service } = setup();
    const pastEvent = await events.create({
      code: 'PAST-1',
      name: 'Yesterday Show',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2026-12-10T19:00:00.000Z'),
      ticketPrice: 30,
      seatsAvailable: 20,
    });

    await expect(service.bookTickets('user-1', pastEvent.id, 1)).rejects.toThrow(ConflictError);
    expect((await events.findById(pastEvent.id))?.seatsAvailable).toBe(20);
  });

  it('throws NotFoundError when booking a non-existent event', async () => {
    const { service } = setup();
    await expect(service.bookTickets('user-1', 'missing-event', 1)).rejects.toThrow(NotFoundError);
  });

  it('cancels a booking by its owner before the event starts and restores seats', async () => {
    const { events, service } = setup();
    const event = await events.create({
      code: 'EVT-3',
      name: 'Derby Match',
      venue: 'Stadium',
      category: 'sports',
      startsAt: new Date('2027-01-20T15:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    const booking = await service.bookTickets('user-1', event.id, 4);
    expect((await events.findById(event.id))?.seatsAvailable).toBe(6);

    const cancelled = await service.cancelBooking('user-1', booking.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await events.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('forbids another user from cancelling someone else’s booking', async () => {
    const { events, service } = setup();
    const event = await events.create({
      code: 'EVT-4',
      name: 'Play',
      venue: 'Stage',
      category: 'theatre',
      startsAt: new Date('2027-01-20T19:00:00.000Z'),
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = await service.bookTickets('user-1', event.id, 2);
    await expect(service.cancelBooking('user-2', booking.id)).rejects.toThrow(ForbiddenError);
    expect((await events.findById(event.id))?.seatsAvailable).toBe(8);
  });

  it('prevents cancelling a booking twice or after the event has started', async () => {
    const { events, service, setNow } = setup();
    const event = await events.create({
      code: 'EVT-5',
      name: 'Keynote',
      venue: 'Main Hall',
      category: 'conference',
      startsAt: new Date('2027-01-20T10:00:00.000Z'),
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    const b1 = await service.bookTickets('user-1', event.id, 2);
    const b2 = await service.bookTickets('user-1', event.id, 1);

    await service.cancelBooking('user-1', b1.id);
    await expect(service.cancelBooking('user-1', b1.id)).rejects.toThrow(ConflictError);

    setNow(new Date('2027-01-20T10:00:00.000Z'));
    await expect(service.cancelBooking('user-1', b2.id)).rejects.toThrow(ConflictError);
    expect((await events.findById(event.id))?.seatsAvailable).toBe(9);
  });
});
