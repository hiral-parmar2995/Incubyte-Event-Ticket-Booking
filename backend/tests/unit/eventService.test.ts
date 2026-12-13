import { describe, it, expect } from 'vitest';
import { EventService } from '../../src/services/eventService.js';
import { ConflictError, NotFoundError } from '../../src/domain/errors.js';
import { FakeEventRepository } from '../fake/fakeEventRepository.js';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const fixedClock = () => new Date(NOW);

function makeService() {
  const events = new FakeEventRepository();
  return { events, service: new EventService(events, fixedClock) };
}

describe('EventService', () => {
  it('creates an event and rejects duplicate event codes', async () => {
    const { service } = makeService();
    const input = {
      code: 'EVT-101',
      name: 'Tech Conf',
      venue: 'Convention Center',
      category: 'conference',
      startsAt: new Date('2027-01-10T09:00:00.000Z'),
      ticketPrice: 99,
      seatsAvailable: 200,
    };

    const created = await service.createEvent(input);
    expect(created.id).toBeDefined();
    expect(created.code).toBe('EVT-101');

    await expect(service.createEvent(input)).rejects.toThrow(ConflictError);
  });

  it('lists only upcoming events ordered by start date by default', async () => {
    const { service } = makeService();

    await service.createEvent({
      code: 'PAST-1',
      name: 'Old Concert',
      venue: 'Arena',
      category: 'concert',
      startsAt: new Date('2026-12-01T18:00:00.000Z'),
      ticketPrice: 40,
      seatsAvailable: 10,
    });
    await service.createEvent({
      code: 'FUT-2',
      name: 'Later Show',
      venue: 'Theater',
      category: 'theatre',
      startsAt: new Date('2027-02-01T18:00:00.000Z'),
      ticketPrice: 60,
      seatsAvailable: 50,
    });
    await service.createEvent({
      code: 'FUT-1',
      name: 'Sooner Match',
      venue: 'Stadium',
      category: 'sports',
      startsAt: new Date('2027-01-05T18:00:00.000Z'),
      ticketPrice: 30,
      seatsAvailable: 100,
    });

    const upcoming = await service.listUpcomingEvents();
    expect(upcoming.map((e) => e.code)).toEqual(['FUT-1', 'FUT-2']);
  });

  it('searches events by name, venue, category, date range, and price range', async () => {
    const { service } = makeService();

    await service.createEvent({
      code: 'C-1',
      name: 'Rock Legends Live',
      venue: 'Wembley Arena',
      category: 'concert',
      startsAt: new Date('2027-01-20T20:00:00.000Z'),
      ticketPrice: 75,
      seatsAvailable: 80,
    });
    await service.createEvent({
      code: 'C-2',
      name: 'Jazz Evening',
      venue: 'Blue Note',
      category: 'concert',
      startsAt: new Date('2027-03-10T20:00:00.000Z'),
      ticketPrice: 35,
      seatsAvailable: 40,
    });
    await service.createEvent({
      code: 'S-1',
      name: 'Finals Cup',
      venue: 'National Stadium',
      category: 'sports',
      startsAt: new Date('2027-01-25T15:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 500,
    });

    const byName = await service.searchEvents({ name: 'rock' });
    expect(byName.map((e) => e.code)).toEqual(['C-1']);

    const byVenue = await service.searchEvents({ venue: 'blue' });
    expect(byVenue.map((e) => e.code)).toEqual(['C-2']);

    const byCategoryAndPrice = await service.searchEvents({
      category: 'concert',
      minPrice: 50,
      maxPrice: 100,
    });
    expect(byCategoryAndPrice.map((e) => e.code)).toEqual(['C-1']);

    const byDateRange = await service.searchEvents({
      startDate: new Date('2027-01-01T00:00:00.000Z'),
      endDate: new Date('2027-01-31T23:59:59.999Z'),
    });
    expect(byDateRange.map((e) => e.code)).toEqual(['C-1', 'S-1']);
  });

  it('updates an event and rejects colliding event codes', async () => {
    const { service } = makeService();
    const first = await service.createEvent({
      code: 'EVT-1',
      name: 'First',
      venue: 'Hall A',
      category: 'conference',
      startsAt: new Date('2027-01-10T10:00:00.000Z'),
      ticketPrice: 25,
      seatsAvailable: 20,
    });
    await service.createEvent({
      code: 'EVT-2',
      name: 'Second',
      venue: 'Hall B',
      category: 'conference',
      startsAt: new Date('2027-01-12T10:00:00.000Z'),
      ticketPrice: 30,
      seatsAvailable: 20,
    });

    const updated = await service.updateEvent(first.id, { name: 'First Updated', ticketPrice: 35 });
    expect(updated.name).toBe('First Updated');
    expect(updated.ticketPrice).toBe(35);

    await expect(service.updateEvent(first.id, { code: 'EVT-2' })).rejects.toThrow(ConflictError);
    await expect(service.updateEvent('missing-id', { name: 'Nope' })).rejects.toThrow(NotFoundError);
  });

  it('adds seats to an event and throws NotFoundError for unknown events', async () => {
    const { service } = makeService();
    const event = await service.createEvent({
      code: 'EVT-SEAT',
      name: 'Workshop',
      venue: 'Room 1',
      category: 'conference',
      startsAt: new Date('2027-01-15T10:00:00.000Z'),
      ticketPrice: 15,
      seatsAvailable: 10,
    });

    const updated = await service.addSeats(event.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    await expect(service.addSeats('non-existent', 10)).rejects.toThrow(NotFoundError);
  });

  it('deletes an event without bookings and rejects deleting one with bookings', async () => {
    const { events, service } = makeService();
    const unused = await service.createEvent({
      code: 'DEL-1',
      name: 'Removable',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2027-01-18T18:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 10,
    });
    const booked = await service.createEvent({
      code: 'DEL-2',
      name: 'Has Bookings',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2027-01-19T18:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 10,
    });
    events.markHasBookings(booked.id);

    await service.deleteEvent(unused.id);
    expect(await events.findById(unused.id)).toBeNull();

    await expect(service.deleteEvent(booked.id)).rejects.toThrow(ConflictError);
    await expect(service.deleteEvent('missing-id')).rejects.toThrow(NotFoundError);
  });
});
