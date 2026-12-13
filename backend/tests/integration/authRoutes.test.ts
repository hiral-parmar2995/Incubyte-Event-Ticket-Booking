import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { AuthService } from '../../src/services/authService.js';
import { FakeUserRepository } from '../fake/fakeUserRepository.js';

const SECRET = 'integration-test-secret';

function buildTestApp() {
  const users = new FakeUserRepository();
  const authService = new AuthService(users, SECRET);
  return createApp({ authService, jwtSecret: SECRET });
}

describe('Auth HTTP endpoints', () => {
  it('POST /api/auth/register creates a USER without leaking passwordHash', async () => {
    const app = buildTestApp();

    const res = await request(app).post('/api/auth/register').send({
      name: 'Hiral',
      email: 'Hiral@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Hiral',
      email: 'Hiral@example.com',
      role: 'USER',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.token).toBe('string');
  });

  it('POST /api/auth/register returns 400 on invalid input', async () => {
    const app = buildTestApp();

    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'bad-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/auth/register returns 409 on duplicate email', async () => {
    const app = buildTestApp();
    const payload = { name: 'Hiral', email: 'Hiral@example.com', password: 'Password123!' };

    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('POST /api/auth/login returns token and user profile for valid credentials', async () => {
    const app = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Hiral',
      email: 'Hiral@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'Hiral@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({
      name: 'Hiral',
      email: 'Hiral@example.com',
      role: 'USER',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/login returns 401 on wrong password', async () => {
    const app = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Hiral',
      email: 'Hiral@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'Hiral@example.com',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me requires authentication and returns current user', async () => {
    const app = buildTestApp();
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Hiral',
      email: 'Hiral@example.com',
      password: 'Password123!',
    });

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(me.status).toBe(200);
    expect(me.body.user).toMatchObject({
      name: 'Hiral',
      email: 'Hiral@example.com',
      role: 'USER',
    });
  });
});
