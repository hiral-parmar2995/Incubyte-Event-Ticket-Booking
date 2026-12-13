import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  BookingRepository,
  BookingWithEvent,
  CreateBookingRecord,
} from '../../domain/booking.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';
import { mapPrismaBookingWithEvent } from './mappers.js';

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createAndDecrementSeats(data: CreateBookingRecord): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      // Atomic guard prevents overselling when concurrent requests target the same seats.
      const updated = await tx.event.updateMany({
        where: {
          id: data.eventId,
          seatsAvailable: { gte: data.tickets },
          startsAt: { gt: data.now },
        },
        data: {
          seatsAvailable: { decrement: data.tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: data.eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.startsAt.getTime() <= data.now.getTime()) {
          throw new ConflictError('Cannot book tickets for an event that has already started');
        }
        throw new ConflictError(
          `Requested ${data.tickets} tickets, but only ${event.seatsAvailable} seats are available`,
        );
      }

      const created = await tx.booking.create({
        data: {
          userId: data.userId,
          eventId: data.eventId,
          tickets: data.tickets,
          totalPrice: new Prisma.Decimal(data.totalPrice.toFixed(2)),
          bookedAt: data.bookedAt,
          status: 'CONFIRMED',
        },
        include: { event: true },
      });

      return mapPrismaBookingWithEvent(created);
    });
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEvent | null> {
    const found = await this.prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });
    return found ? mapPrismaBookingWithEvent(found) : null;
  }

  async listByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map(mapPrismaBookingWithEvent);
  }

  async cancelAndRestoreSeats(
    bookingId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      // Atomic status transition ensures a booking cannot be cancelled and refunded twice.
      const transitioned = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
      });

      if (transitioned.count === 0) {
        const existing = await tx.booking.findUnique({ where: { id: bookingId } });
        if (!existing) {
          throw new NotFoundError('Booking not found');
        }
        throw new ConflictError('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: { increment: tickets } },
      });

      const updated = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      return mapPrismaBookingWithEvent(updated);
    });
  }
}
