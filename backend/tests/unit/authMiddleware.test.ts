import { describe, it, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { createAuthenticateMiddleware, requireAdmin } from '../../src/http/middleware/authMiddleware.js';
import { ForbiddenError, UnauthorizedError } from '../../src/domain/errors.js';

const SECRET = 'test-secret';

function mockReq(authHeader?: string): Request {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
  } as unknown as Request;
}

describe('authMiddleware', () => {
  const authenticate = createAuthenticateMiddleware(SECRET);
  const res = {} as Response;

  it('rejects requests without an Authorization Bearer header', () => {
    const next = vi.fn() as unknown as NextFunction;
    authenticate(mockReq(), res, next);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('rejects requests with an invalid JWT', () => {
    const next = vi.fn() as unknown as NextFunction;
    authenticate(mockReq('Bearer invalid.token.here'), res, next);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('attaches user id and role for a valid JWT', () => {
    const token = jwt.sign({ role: 'ADMIN' }, SECRET, { subject: 'user-42', expiresIn: '1h' });
    const req = mockReq(`Bearer ${token}`);
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ id: 'user-42', role: 'ADMIN' });
  });

  it('rejects non-admin users in requireAdmin', () => {
    const req = { user: { id: 'user-1', role: 'USER' } } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('allows admin users in requireAdmin', () => {
    const req = { user: { id: 'admin-1', role: 'ADMIN' } } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
