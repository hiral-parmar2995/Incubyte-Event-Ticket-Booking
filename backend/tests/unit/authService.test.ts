import { describe, it, expect } from 'vitest';
import { AuthService } from '../../src/services/authService.js';
import { ConflictError } from '../../src/domain/errors.js';
import { FakeUserRepository } from '../fake/fakeUserRepository.js';

const SECRET = 'test-secret';

describe('AuthService.register', () => {
  it('creates a normal user and never stores the plain password', async () => {
    const users = new FakeUserRepository();
    const service = new AuthService(users, SECRET);

    const user = await service.register({
      name: 'Hiral',
      email: 'Hiral@example.com',
      password: 'Secret123',
    });

    expect(user.role).toBe('USER');
    const stored = await users.findByEmail('Hiral@example.com');
    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe('Secret123');
  });

  it('rejects an email that is already registered', async () => {
    const service = new AuthService(new FakeUserRepository(), SECRET);
    const input = { name: 'Hiral', email: 'Hiral@example.com', password: 'Secret123' };

    await service.register(input);

    await expect(service.register(input)).rejects.toThrow(ConflictError);
  });
});