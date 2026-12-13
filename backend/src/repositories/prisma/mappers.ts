import type { Booking as PrismaBooking, Event as PrismaEvent } from '@prisma/client';
import type { Event } from '../../domain/event.js';
import type { BookingWithEvent } from '../../domain/booking.js';

export function mapPrismaEvent(row: PrismaEvent): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.startsAt,
    ticketPrice: Number(row.ticketPrice),
    seatsAvailable: row.seatsAvailable,
  };
}

export function mapPrismaBookingWithEvent(
  row: PrismaBooking & { event: PrismaEvent },
): BookingWithEvent {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    totalPrice: Number(row.totalPrice),
    bookedAt: row.bookedAt,
    status: row.status,
    event: {
      id: row.event.id,
      code: row.event.code,
      name: row.event.name,
      venue: row.event.venue,
      category: row.event.category,
      startsAt: row.event.startsAt,
      ticketPrice: Number(row.event.ticketPrice),
    },
  };
}
