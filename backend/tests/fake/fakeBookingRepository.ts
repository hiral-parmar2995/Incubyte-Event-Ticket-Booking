import type {
  Booking,
  BookingRepository,
  BookingWithEvent,
  CreateBookingRecord,
} from '../../src/domain/booking.js';
import { ConflictError, NotFoundError } from '../../src/domain/errors.js';
import type { FakeEventRepository } from './fakeEventRepository.js';

export class FakeBookingRepository implements BookingRepository {
  private bookings: Booking[] = [];
  private nextId = 1;

  constructor(private readonly events: FakeEventRepository) {}

  async createAndDecrementSeats(data: CreateBookingRecord): Promise<BookingWithEvent> {
    const event = await this.events.findById(data.eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (event.seatsAvailable < data.tickets) {
      throw new ConflictError('Insufficient seats available');
    }

    const updatedEvent = await this.events.update(event.id, {
      seatsAvailable: event.seatsAvailable - data.tickets,
    });
    this.events.markHasBookings(event.id);

    const booking: Booking = {
      id: `bkg-${this.nextId++}`,
      userId: data.userId,
      eventId: data.eventId,
      tickets: data.tickets,
      totalPrice: data.totalPrice,
      bookedAt: data.bookedAt,
      status: 'CONFIRMED',
    };
    this.bookings.push(booking);

    return this.attachEvent(booking, updatedEvent);
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEvent | null> {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) return null;

    const event = await this.events.findById(booking.eventId);
    if (!event) return null;

    return this.attachEvent(booking, event);
  }

  async listByUser(userId: string): Promise<BookingWithEvent[]> {
    const matching = this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    const results: BookingWithEvent[] = [];
    for (const booking of matching) {
      const event = await this.events.findById(booking.eventId);
      if (event) {
        results.push(this.attachEvent(booking, event));
      }
    }
    return results;
  }

  async cancelAndRestoreSeats(
    bookingId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEvent> {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }
    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking is already cancelled');
    }

    booking.status = 'CANCELLED';
    const updatedEvent = await this.events.addSeats(eventId, tickets);

    return this.attachEvent(booking, updatedEvent);
  }

  private attachEvent(
    booking: Booking,
    event: {
      id: string;
      code: string;
      name: string;
      venue: string;
      category: string;
      startsAt: Date;
      ticketPrice: number;
    },
  ): BookingWithEvent {
    return {
      ...booking,
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt,
        ticketPrice: event.ticketPrice,
      },
    };
  }
}
