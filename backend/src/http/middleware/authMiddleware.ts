import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors.js';
import type { Role } from '../../domain/user.js';

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface TokenPayload extends jwt.JwtPayload {
  role?: Role;
}

/**
 * Verifies the Bearer JWT and attaches the authenticated user identity to `req.user`.
 */
export function createAuthenticateMiddleware(jwtSecret: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid authorization header'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing authentication token'));
      return;
    }

    try {
      const payload = jwt.verify(token, jwtSecret) as TokenPayload;
      if (!payload.sub || (payload.role !== 'USER' && payload.role !== 'ADMIN')) {
        next(new UnauthorizedError('Invalid token payload'));
        return;
      }

      req.user = { id: payload.sub, role: payload.role };
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

/**
 * Ensures the authenticated user holds the ADMIN role.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }

  if (req.user.role !== 'ADMIN') {
    next(new ForbiddenError('Admin privileges are required for this action'));
    return;
  }

  next();
}
