import type {
  CreateEventData,
  Event,
  EventRepository,
  EventSearchFilters,
  UpdateEventData,
} from '../domain/event.js';
import { ConflictError, NotFoundError } from '../domain/errors.js';

export type Clock = () => Date;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock = () => new Date(),
  ) {}

  async createEvent(input: CreateEventData): Promise<Event> {
    const existing = await this.events.findByCode(input.code);
    if (existing) {
      throw new ConflictError(`Event code "${input.code}" already exists`);
    }

    return this.events.create({
      ...input,
      ticketPrice: roundCurrency(input.ticketPrice),
    });
  }

  async listUpcomingEvents(options?: { includePast?: boolean | undefined }): Promise<Event[]> {
    if (options?.includePast) {
      return this.events.listAll();
    }
    return this.events.listUpcoming(this.now());
  }

  async searchEvents(filters: EventSearchFilters): Promise<Event[]> {
    return this.events.search(filters, this.now());
  }

  async getEventById(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async updateEvent(id: string, input: UpdateEventData): Promise<Event> {
    const current = await this.getEventById(id);

    if (input.code !== undefined && input.code !== current.code) {
      const collision = await this.events.findByCode(input.code);
      if (collision) {
        throw new ConflictError(`Event code "${input.code}" already exists`);
      }
    }

    const normalized: UpdateEventData = {
      ...input,
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: roundCurrency(input.ticketPrice) }
        : {}),
    };

    return this.events.update(id, normalized);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    await this.getEventById(id);
    return this.events.addSeats(id, seats);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.getEventById(id);
    if (await this.events.hasBookings(id)) {
      throw new ConflictError('Cannot delete an event that has existing bookings');
    }
    await this.events.delete(id);
  }
}

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}
