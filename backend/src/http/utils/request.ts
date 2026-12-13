import type { Request } from 'express';
import { UnauthorizedError, ValidationError } from '../../domain/errors.js';

export function requireParam(req: Request, key: string): string {
  const raw = req.params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new ValidationError(`Missing route parameter: ${key}`);
  }
  return value;
}

export function requireAuthUser(req: Request) {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user;
}
