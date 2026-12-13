import { describe, it, expect } from 'vitest';
import { AuthService } from '../../src/services/authService';
import { FakeUserRepository } from '../fakes/fakeUserRepository';

describe('AuthService.register', () => {
  it('creates a normal user and never stores the plain password', async () => {
    const users = new FakeUserRepository();
    const service = new AuthService(users);

    const user = await service.register({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Secret123',
    });

    expect(user.role).toBe('USER');
    const stored = await users.findByEmail('asha@example.com');
    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe('Secret123');
  });
});