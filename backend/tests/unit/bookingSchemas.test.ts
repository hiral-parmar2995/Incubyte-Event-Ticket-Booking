import { describe, it, expect } from 'vitest';
import { bookTicketsSchema } from '../../src/validators/bookingSchemas.js';

describe('bookTicketsSchema', () => {
  it('accepts a positive whole number of tickets', () => {
    const result = bookTicketsSchema.safeParse({ tickets: 2 });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tickets).toBe(2);
    }
  });

  it('rejects zero, negative, fractional, or non-numeric ticket counts', () => {
    expect(bookTicketsSchema.safeParse({ tickets: 0 }).success).toBe(false);
    expect(bookTicketsSchema.safeParse({ tickets: -2 }).success).toBe(false);
    expect(bookTicketsSchema.safeParse({ tickets: 1.5 }).success).toBe(false);
    expect(bookTicketsSchema.safeParse({ tickets: 'two' }).success).toBe(false);
  });
});
