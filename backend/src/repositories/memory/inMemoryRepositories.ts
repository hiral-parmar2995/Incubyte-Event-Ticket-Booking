import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { User, UserRepository } from '../../domain/user.js';
import type {
  CreateEventData,
  Event,
  EventRepository,
  EventSearchFilters,
  UpdateEventData,
} from '../../domain/event.js';
import type {
  Booking,
  BookingRepository,
  BookingWithEvent,
  CreateBookingRecord,
} from '../../domain/booking.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';

export class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    const found = this.users.find((u) => u.email.toLowerCase() === normalized);
    return found ? { ...found } : null;
  }

  async findById(id: string): Promise<User | null> {
    const found = this.users.find((u) => u.id === id);
    return found ? { ...found } : null;
  }

  async create(data: Omit<User, 'id'>): Promise<User> {
    const user: User = { ...data, id: randomUUID() };
    this.users.push(user);
    return { ...user };
  }
}

export class InMemoryEventRepository implements EventRepository {
  private events: Event[] = [];
  private bookedEventIds = new Set<string>();

  markHasBookings(eventId: string): void {
    this.bookedEventIds.add(eventId);
  }

  async create(data: CreateEventData): Promise<Event> {
    const existing = await this.findByCode(data.code);
    if (existing) {
      throw new ConflictError(`Event code "${data.code}" already exists`);
    }
    const event: Event = { ...data, id: randomUUID() };
    this.events.push(event);
    return { ...event };
  }

  async findById(id: string): Promise<Event | null> {
    const found = this.events.find((e) => e.id === id);
    return found ? { ...found } : null;
  }

  async findByCode(code: string): Promise<Event | null> {
    const found = this.events.find((e) => e.code === code);
    return found ? { ...found } : null;
  }

  async listUpcoming(now: Date): Promise<Event[]> {
    return this.events
      .filter((e) => e.startsAt.getTime() > now.getTime())
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((e) => ({ ...e }));
  }

  async listAll(): Promise<Event[]> {
    return [...this.events]
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((e) => ({ ...e }));
  }

  async search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    const includePast = filters.includePast === true || filters.startDate !== undefined;

    return this.events
      .filter((e) => {
        if (!includePast && e.startsAt.getTime() <= now.getTime()) return false;
        if (filters.q) {
          const needle = filters.q.toLowerCase();
          const haystack = `${e.code} ${e.name} ${e.venue} ${e.category}`.toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) {
          return false;
        }
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
          return false;
        }
        if (
          filters.category &&
          !e.category.toLowerCase().includes(filters.category.toLowerCase())
        ) {
          return false;
        }
        if (filters.startDate && e.startsAt.getTime() < filters.startDate.getTime()) {
          return false;
        }
        if (filters.endDate && e.startsAt.getTime() > filters.endDate.getTime()) {
          return false;
        }
        if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((e) => ({ ...e }));
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) throw new NotFoundError('Event not found');

    const current = this.events[idx]!;
    if (data.code !== undefined && data.code !== current.code) {
      const collision = await this.findByCode(data.code);
      if (collision) {
        throw new ConflictError(`Event code "${data.code}" already exists`);
      }
    }

    const updated: Event = {
      id: current.id,
      code: data.code ?? current.code,
      name: data.name ?? current.name,
      venue: data.venue ?? current.venue,
      category: data.category ?? current.category,
      startsAt: data.startsAt ?? current.startsAt,
      ticketPrice: data.ticketPrice ?? current.ticketPrice,
      seatsAvailable: data.seatsAvailable ?? current.seatsAvailable,
    };
    this.events[idx] = updated;
    return { ...updated };
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) throw new NotFoundError('Event not found');

    const current = this.events[idx]!;
    const updated: Event = {
      ...current,
      seatsAvailable: current.seatsAvailable + seats,
    };
    this.events[idx] = updated;
    return { ...updated };
  }

  async hasBookings(id: string): Promise<boolean> {
    return this.bookedEventIds.has(id);
  }

  async delete(id: string): Promise<void> {
    const exists = this.events.some((e) => e.id === id);
    if (!exists) throw new NotFoundError('Event not found');
    this.events = this.events.filter((e) => e.id !== id);
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  private bookings: Booking[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async createAndDecrementSeats(data: CreateBookingRecord): Promise<BookingWithEvent> {
    const event = await this.events.findById(data.eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (event.startsAt.getTime() <= data.now.getTime()) {
      throw new ConflictError('Cannot book tickets for an event that has already started');
    }
    if (event.seatsAvailable < data.tickets) {
      throw new ConflictError(
        `Requested ${data.tickets} tickets, but only ${event.seatsAvailable} seats are available`,
      );
    }

    const updatedEvent = await this.events.update(event.id, {
      seatsAvailable: event.seatsAvailable - data.tickets,
    });
    this.events.markHasBookings(event.id);

    const booking: Booking = {
      id: randomUUID(),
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

  private attachEvent(booking: Booking, event: Event): BookingWithEvent {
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

export async function seedInMemoryRepositories(
  userRepo: InMemoryUserRepository,
  eventRepo: InMemoryEventRepository,
): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const userPasswordHash = await bcrypt.hash('User1234!', 10);

  await userRepo.create({
    name: 'StagePass Admin',
    email: 'admin@stagepass.dev',
    passwordHash: adminPasswordHash,
    role: 'ADMIN',
  });

  await userRepo.create({
    name: 'Hiral Parmar',
    email: 'Hiral@stagepass.dev',
    passwordHash: userPasswordHash,
    role: 'USER',
  });

  const sampleEvents: CreateEventData[] = [
    {
      code: 'CON-2027-01',
      name: 'Indie Horizon Live',
      venue: 'Riverfront Amphitheatre, Ahmedabad',
      category: 'concert',
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 49,
      seatsAvailable: 120,
    },
    {
      code: 'TECH-2027-02',
      name: 'Software Craftsmanship Summit',
      venue: 'Convention Center Hall A, Pune',
      category: 'conference',
      startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      ticketPrice: 89,
      seatsAvailable: 75,
    },
    {
      code: 'SPT-2027-03',
      name: 'Premier T20 Night Clash',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      startsAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      ticketPrice: 65,
      seatsAvailable: 250,
    },
    {
      code: 'THT-2027-04',
      name: 'The Glass Menagerie',
      venue: 'Tagore Memorial Theatre',
      category: 'theatre',
      startsAt: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
      ticketPrice: 35,
      seatsAvailable: 45,
    },
    {
      code: 'CON-2027-05',
      name: 'Midnight Jazz Quartet',
      venue: 'Blue Note Lounge, Mumbai',
      category: 'concert',
      startsAt: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
      ticketPrice: 55,
      seatsAvailable: 6,
    },
    {
      code: 'TECH-2027-06',
      name: 'AI & TDD Hands-On Workshop',
      venue: 'Innovation Hub, Bengaluru',
      category: 'conference',
      startsAt: new Date(Date.now() + 42 * 24 * 60 * 60 * 1000),
      ticketPrice: 29,
      seatsAvailable: 0,
    },
  ];

  for (const event of sampleEvents) {
    await eventRepo.create(event);
  }
}
