import type { Event } from './event.js';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingWithEvent extends Booking {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'ticketPrice'>;
}

export interface CreateBookingRecord {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  now: Date;
}

export interface BookingRepository {
  createAndDecrementSeats(data: CreateBookingRecord): Promise<BookingWithEvent>;
  findByIdWithEvent(id: string): Promise<BookingWithEvent | null>;
  listByUser(userId: string): Promise<BookingWithEvent[]>;
  cancelAndRestoreSeats(bookingId: string, eventId: string, tickets: number): Promise<BookingWithEvent>;
}
