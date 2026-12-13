import { z } from 'zod';

const nonEmptyTrimmed = (label: string) =>
  z.string().trim().min(1, `${label} is required`);

const priceSchema = z.coerce
  .number({ message: 'Ticket price must be a number' })
  .finite('Ticket price must be finite')
  .min(0, 'Ticket price cannot be negative');

const seatsSchema = z.coerce
  .number({ message: 'Seats available must be a number' })
  .int('Seats available must be a whole number')
  .min(0, 'Seats available cannot be negative');

const dateSchema = z.coerce.date({ message: 'Valid event date and time is required' });

export const createEventSchema = z.object({
  code: nonEmptyTrimmed('Event code'),
  name: nonEmptyTrimmed('Event name'),
  venue: nonEmptyTrimmed('Venue'),
  category: nonEmptyTrimmed('Category'),
  startsAt: dateSchema,
  ticketPrice: priceSchema,
  seatsAvailable: seatsSchema,
});

export const updateEventSchema = z
  .object({
    code: nonEmptyTrimmed('Event code').optional(),
    name: nonEmptyTrimmed('Event name').optional(),
    venue: nonEmptyTrimmed('Venue').optional(),
    category: nonEmptyTrimmed('Category').optional(),
    startsAt: dateSchema.optional(),
    ticketPrice: priceSchema.optional(),
    seatsAvailable: seatsSchema.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'At least one field must be provided to update',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

function parseQueryDate(raw: unknown, endOfDay: boolean): Date | undefined {
  if (raw === undefined || raw === '') return undefined;
  if (raw instanceof Date) return raw;
  if (typeof raw !== 'string') return new Date(NaN);

  const trimmed = raw.trim();
  // Expand date-only filters (YYYY-MM-DD) to end-of-day UTC for inclusive upper bounds.
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59.999Z`);
  }
  return new Date(trimmed);
}

const optionalQueryNumber = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : val),
  z.coerce.number().finite().min(0).optional(),
);

const optionalQueryString = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().optional(),
);

const optionalStartDate = z.preprocess(
  (val) => parseQueryDate(val, false),
  z.date({ message: 'Invalid startDate' }).optional(),
);

const optionalEndDate = z.preprocess(
  (val) => parseQueryDate(val, true),
  z.date({ message: 'Invalid endDate' }).optional(),
);

const optionalBoolean = z.preprocess(
  (val) => (val === 'true' ? true : val === 'false' ? false : val),
  z.boolean().optional(),
);

export const searchEventsSchema = z
  .object({
    q: optionalQueryString,
    name: optionalQueryString,
    venue: optionalQueryString,
    category: optionalQueryString,
    startDate: optionalStartDate,
    endDate: optionalEndDate,
    minPrice: optionalQueryNumber,
    maxPrice: optionalQueryNumber,
    includePast: optionalBoolean,
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] },
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate <= data.endDate,
    { message: 'startDate cannot be after endDate', path: ['startDate'] },
  );
