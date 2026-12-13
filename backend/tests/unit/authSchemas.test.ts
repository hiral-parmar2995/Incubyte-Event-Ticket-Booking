import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from '../../src/validators/authSchemas.js';

describe('registerSchema', () => {
  const valid = { name: 'Asha', email: 'asha@example.com', password: 'Secret123' };

  it('accepts valid input', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid email', () => {
    expect(registerSchema.safeParse({ ...valid, email: 'not-an-email' }).success).toBe(false);
  });

  it('rejects a password shorter than 8 characters', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'Ab1' }).success).toBe(false);
  });

  it('rejects an empty name', () => {
    expect(registerSchema.safeParse({ ...valid, name: '  ' }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials and normalizes email', () => {
    const result = loginSchema.safeParse({
      email: '  Asha@Example.COM ',
      password: 'Secret123',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('asha@example.com');
    }
  });

  it('rejects an empty password', () => {
    expect(loginSchema.safeParse({ email: 'asha@example.com', password: '' }).success).toBe(false);
  });
});