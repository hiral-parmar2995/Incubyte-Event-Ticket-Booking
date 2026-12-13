import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/authService.js';
import { UnauthorizedError } from '../../src/domain/errors.js';
import { FakeUserRepository } from '../fake/fakeUserRepository.js';

const SECRET = 'test-secret';
const credentials = { email: 'Hiral@example.com', password: 'Secret123' };

async function serviceWithRegisteredUser() {
  const service = new AuthService(new FakeUserRepository(), SECRET);
  await service.register({ name: 'Hiral', ...credentials });
  return service;
}

describe('AuthService.login', () => {
  it('returns a JWT carrying the user id and role', async () => {
    const service = await serviceWithRegisteredUser();

    const token = await service.login(credentials);

    const payload = jwt.verify(token, SECRET) as jwt.JwtPayload;
    expect(payload.sub).toBeDefined();
    expect(payload.role).toBe('USER');
  });

  it('rejects a wrong password', async () => {
    const service = await serviceWithRegisteredUser();

    await expect(
      service.login({ ...credentials, password: 'WrongPass1' }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it('rejects an unknown email with the same error', async () => {
    const service = await serviceWithRegisteredUser();

    await expect(
      service.login({ email: 'nobody@example.com', password: 'Secret123' }),
    ).rejects.toThrow(UnauthorizedError);
  });
});