import type { User, UserRepository } from '../../src/domain/user.js';

// Test-only fake. The real app uses PostgreSQL via Prisma.
export class FakeUserRepository implements UserRepository {
  private users: User[] = [];

  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async create(data: Omit<User, 'id'>) {
    const user = { ...data, id: String(this.users.length + 1) };
    this.users.push(user);
    return user;
  }
}