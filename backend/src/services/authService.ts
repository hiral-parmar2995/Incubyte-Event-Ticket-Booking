import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { toPublicUser, type PublicUser, type User, type UserRepository } from '../domain/user.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../domain/errors.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthSession {
  token: string;
  user: PublicUser;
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

  async registerWithToken(input: RegisterInput): Promise<AuthSession> {
    const user = await this.register(input);
    return {
      token: this.issueToken(user),
      user: toPublicUser(user),
    };
  }

  async login(input: LoginInput): Promise<string> {
    const session = await this.loginWithSession(input);
    return session.token;
  }

  async loginWithSession(input: LoginInput): Promise<AuthSession> {
    const user = await this.users.findByEmail(input.email);
    const passwordMatches =
      user !== null && (await bcrypt.compare(input.password, user.passwordHash));

    // One generic message, so attackers can't tell which emails exist.
    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      token: this.issueToken(user),
      user: toPublicUser(user),
    };
  }

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return toPublicUser(user);
  }

  private issueToken(user: User): string {
    return jwt.sign({ role: user.role }, this.jwtSecret, {
      subject: user.id,
      expiresIn: '1h',
    });
  }
}
