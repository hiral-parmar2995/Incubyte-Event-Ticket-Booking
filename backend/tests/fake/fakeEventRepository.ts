import type {
  CreateEventData,
  Event,
  EventRepository,
  EventSearchFilters,
  UpdateEventData,
} from '../../src/domain/event.js';
import { NotFoundError } from '../../src/domain/errors.js';

export class FakeEventRepository implements EventRepository {
  private events: Event[] = [];
  private bookedEventIds = new Set<string>();
  private nextId = 1;

  markHasBookings(eventId: string): void {
    this.bookedEventIds.add(eventId);
  }

  async create(data: CreateEventData): Promise<Event> {
    const event: Event = { ...data, id: `evt-${this.nextId++}` };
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
    this.events = this.events.filter((e) => e.id !== id);
  }
}
