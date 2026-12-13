import { describe, it, expect } from 'vitest';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../../src/validators/eventSchemas.js';

describe('eventSchemas', () => {
  const validEvent = {
    code: 'EVT-101',
    name: 'Indie Music Night',
    venue: 'Blue Note Arena',
    category: 'concert',
    startsAt: '2027-01-15T19:00:00.000Z',
    ticketPrice: 49.99,
    seatsAvailable: 120,
  };

  describe('createEventSchema', () => {
    it('accepts valid event payload', () => {
      const result = createEventSchema.safeParse(validEvent);
      expect(result.success).toBe(true);
    });

    it('rejects negative ticketPrice or fractional seatsAvailable', () => {
      expect(createEventSchema.safeParse({ ...validEvent, ticketPrice: -5 }).success).toBe(false);
      expect(
        createEventSchema.safeParse({ ...validEvent, seatsAvailable: 10.5 }).success,
      ).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, seatsAvailable: -1 }).success).toBe(false);
    });

    it('rejects blank required fields', () => {
      expect(createEventSchema.safeParse({ ...validEvent, code: '   ' }).success).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, name: '' }).success).toBe(false);
    });
  });

  describe('updateEventSchema', () => {
    it('allows partial updates and rejects empty updates', () => {
      expect(updateEventSchema.safeParse({ name: 'Updated Name' }).success).toBe(true);
      expect(updateEventSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('addSeatsSchema', () => {
    it('requires a whole number >= 1', () => {
      expect(addSeatsSchema.safeParse({ seats: 50 }).success).toBe(true);
      expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: -10 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: 2.5 }).success).toBe(false);
    });
  });

  describe('searchEventsSchema', () => {
    it('coerces price range and validates minPrice <= maxPrice', () => {
      const valid = searchEventsSchema.safeParse({
        name: 'Indie',
        minPrice: '10',
        maxPrice: '100',
      });
      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.minPrice).toBe(10);
        expect(valid.data.maxPrice).toBe(100);
      }

      const inverted = searchEventsSchema.safeParse({
        minPrice: '100',
        maxPrice: '50',
      });
      expect(inverted.success).toBe(false);
    });

    it('validates startDate <= endDate', () => {
      const inverted = searchEventsSchema.safeParse({
        startDate: '2027-05-10',
        endDate: '2027-05-01',
      });
      expect(inverted.success).toBe(false);
    });
  });
});
