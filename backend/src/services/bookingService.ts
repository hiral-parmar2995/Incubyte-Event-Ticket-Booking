import type { BookingRepository, BookingWithEvent } from '../domain/booking.js';
import type { EventRepository } from '../domain/event.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../domain/errors.js';
import type { Clock } from './eventService.js';
import { roundCurrency } from '../domain/money.js';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly now: Clock = () => new Date(),
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Tickets must be a whole number of at least 1');
    }

    const event = await this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    const currentTime = this.now();
    if (event.startsAt.getTime() <= currentTime.getTime()) {
      throw new ConflictError('Cannot book tickets for an event that has already started');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError(
        `Requested ${tickets} tickets, but only ${event.seatsAvailable} seats are available`,
      );
    }

    const totalPrice = roundCurrency(event.ticketPrice * tickets);

    return this.bookings.createAndDecrementSeats({
      userId,
      eventId,
      tickets,
      totalPrice,
      bookedAt: currentTime,
      now: currentTime,
    });
  }

  async listUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.listByUser(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    const booking = await this.bookings.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking is already cancelled');
    }

    if (booking.event.startsAt.getTime() <= this.now().getTime()) {
      throw new ConflictError('Cannot cancel a booking after the event has started');
    }

    return this.bookings.cancelAndRestoreSeats(booking.id, booking.eventId, booking.tickets);
  }
}
