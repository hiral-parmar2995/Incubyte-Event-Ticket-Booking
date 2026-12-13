import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { AuthService } from '../../src/services/authService.js';
import { EventService } from '../../src/services/eventService.js';
import { BookingService } from '../../src/services/bookingService.js';
import { FakeUserRepository } from '../fake/fakeUserRepository.js';
import { FakeEventRepository } from '../fake/fakeEventRepository.js';
import { FakeBookingRepository } from '../fake/fakeBookingRepository.js';

const SECRET = 'integration-test-secret';

function makeToken(id: string, role: 'USER' | 'ADMIN') {
  return jwt.sign({ role }, SECRET, { subject: id, expiresIn: '1h' });
}

function buildTestApp(now = new Date('2026-12-15T12:00:00.000Z')) {
  const clock = () => new Date(now);
  const users = new FakeUserRepository();
  const events = new FakeEventRepository();
  const bookings = new FakeBookingRepository(events);
  const authService = new AuthService(users, SECRET);
  const eventService = new EventService(events, clock);
  const bookingService = new BookingService(bookings, events, clock);

  return {
    app: createApp({ authService, eventService, bookingService, jwtSecret: SECRET }),
    events,
  };
}

describe('Bookings HTTP endpoints', () => {
  it('requires authentication on booking endpoints', async () => {
    const { app } = buildTestApp();
    expect((await request(app).post('/api/events/evt-1/book').send({ tickets: 1 })).status).toBe(401);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    expect((await request(app).post('/api/bookings/bkg-1/cancel')).status).toBe(401);
  });

  it('books tickets, lists user bookings, and cancels own booking', async () => {
    const { app } = buildTestApp();
    const adminToken = makeToken('admin-1', 'ADMIN');
    const userToken = makeToken('user-1', 'USER');
    const otherUserToken = makeToken('user-2', 'USER');

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'BKG-101',
        name: 'Arena Rock',
        venue: 'City Arena',
        category: 'concert',
        startsAt: '2027-03-01T20:00:00.000Z',
        ticketPrice: 60,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.event.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.tickets).toBe(2);
    expect(bookRes.body.booking.totalPrice).toBe(120);
    expect(bookRes.body.booking.status).toBe('CONFIRMED');

    const eventsAfterBook = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfterBook.body.events[0].seatsAvailable).toBe(8);

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);

    const bookingId = bookRes.body.booking.id;

    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(forbiddenCancel.status).toBe(403);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('CANCELLED');

    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancel.status).toBe(409);

    const eventsAfterCancel = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfterCancel.body.events[0].seatsAvailable).toBe(10);
  });

  it('rejects invalid ticket counts and past events with clear errors', async () => {
    const { app, events } = buildTestApp();
    const userToken = makeToken('user-1', 'USER');
    const past = await events.create({
      code: 'OLD-1',
      name: 'Past Event',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2026-12-01T18:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 5,
    });
    const upcoming = await events.create({
      code: 'NEW-1',
      name: 'Future Event',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2027-02-01T18:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 5,
    });

    const pastRes = await request(app)
      .post(`/api/events/${past.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(409);

    const invalidRes = await request(app)
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 0 });
    expect(invalidRes.status).toBe(400);

    const overbookRes = await request(app)
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 });
    expect(overbookRes.status).toBe(409);
  });
});
