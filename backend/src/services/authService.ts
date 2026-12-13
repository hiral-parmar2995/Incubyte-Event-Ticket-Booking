import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { User, UserRepository } from '../domain/user.js';
import { ConflictError, UnauthorizedError } from '../domain/errors.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
  ) {}

  async register(input: RegisterInput): Promise<User> {
    if (await this.users.findByEmail(input.email)) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    // Role is always USER here: nobody can self-register as admin.
    return this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });
  }

  async login(input: LoginInput): Promise<string> {
    const user = await this.users.findByEmail(input.email);
    const passwordMatches =
      user !== null && (await bcrypt.compare(input.password, user.passwordHash));

    // One generic message, so attackers can't tell which emails exist.
    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return jwt.sign({ role: user.role }, this.jwtSecret, {
      subject: user.id,
      expiresIn: '1h',
    });
  }
}