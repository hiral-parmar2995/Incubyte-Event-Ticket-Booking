import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { AuthService } from '../../src/services/authService.js';
import { EventService } from '../../src/services/eventService.js';
import { FakeUserRepository } from '../fake/fakeUserRepository.js';
import { FakeEventRepository } from '../fake/fakeEventRepository.js';

const SECRET = 'integration-test-secret';

function makeToken(id: string, role: 'USER' | 'ADMIN') {
  return jwt.sign({ role }, SECRET, { subject: id, expiresIn: '1h' });
}

function buildTestApp() {
  const users = new FakeUserRepository();
  const events = new FakeEventRepository();
  const authService = new AuthService(users, SECRET);
  const eventService = new EventService(events, () => new Date('2026-12-15T12:00:00.000Z'));

  return createApp({
    authService,
    eventService,
    jwtSecret: SECRET,
  });
}

describe('Events HTTP endpoints', () => {
  const sampleEvent = {
    code: 'EVT-2027',
    name: 'Symphony Gala',
    venue: 'Grand Hall',
    category: 'concert',
    startsAt: '2027-02-20T19:30:00.000Z',
    ticketPrice: 85,
    seatsAvailable: 100,
  };

  it('rejects unauthenticated requests to protected event endpoints', async () => {
    const app = buildTestApp();

    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events/search')).status).toBe(401);
    expect((await request(app).post('/api/events').send(sampleEvent)).status).toBe(401);
  });

  it('forbids non-admin users from mutating events or adding seats', async () => {
    const app = buildTestApp();
    const userToken = makeToken('user-1', 'USER');

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent);
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put('/api/events/evt-1')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete('/api/events/evt-1')
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);

    const seatsRes = await request(app)
      .post('/api/events/evt-1/add-seats')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(seatsRes.status).toBe(403);
  });

  it('allows ADMIN to create, update, add seats, and delete events while enforcing unique codes', async () => {
    const app = buildTestApp();
    const adminToken = makeToken('admin-1', 'ADMIN');
    const userToken = makeToken('user-1', 'USER');

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    expect(created.status).toBe(201);
    expect(created.body.event.code).toBe('EVT-2027');

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);
    expect(duplicate.status).toBe(409);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.events).toHaveLength(1);

    const eventId = created.body.event.id;
    const singleRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(singleRes.status).toBe(200);
    expect(singleRes.body.event.id).toBe(eventId);

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 95 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.ticketPrice).toBe(95);

    const seatsAdded = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(seatsAdded.status).toBe(200);
    expect(seatsAdded.body.event.seatsAvailable).toBe(150);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);
  });

  it('supports searching events via GET /api/events/search', async () => {
    const app = buildTestApp();
    const adminToken = makeToken('admin-1', 'ADMIN');
    const userToken = makeToken('user-1', 'USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'CONF-1',
        name: 'Craft Summit',
        venue: 'Tech Park',
        category: 'conference',
        startsAt: '2027-04-10T09:00:00.000Z',
        ticketPrice: 40,
        seatsAvailable: 60,
      });

    const searchRes = await request(app)
      .get('/api/events/search?category=conference&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);
    expect(searchRes.body.events[0].code).toBe('CONF-1');
  });
});
