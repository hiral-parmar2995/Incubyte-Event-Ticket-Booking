import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Role } from './user.js';

export interface PasswordHasher {
  hash(plainText: string): Promise<string>;
  compare(plainText: string, passwordHash: string): Promise<boolean>;
}

export interface TokenPayloadInput {
  userId: string;
  role: Role;
}

export interface TokenSigner {
  sign(payload: TokenPayloadInput): string;
}

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly rounds = 10) {}

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.rounds);
  }

  compare(plainText: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(plainText, passwordHash);
  }
}

export class JwtTokenSigner implements TokenSigner {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: NonNullable<jwt.SignOptions['expiresIn']> = '1h',
  ) {}

  sign(payload: TokenPayloadInput): string {
    return jwt.sign({ role: payload.role }, this.secret, {
      subject: payload.userId,
      expiresIn: this.expiresIn,
    });
  }
}
