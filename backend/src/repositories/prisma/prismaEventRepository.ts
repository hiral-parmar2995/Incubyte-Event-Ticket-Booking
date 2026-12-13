import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  CreateEventData,
  Event,
  EventRepository,
  EventSearchFilters,
  UpdateEventData,
} from '../../domain/event.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';
import { mapPrismaEvent } from './mappers.js';

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateEventData): Promise<Event> {
    try {
      const created = await this.prisma.event.create({
        data: {
          code: data.code,
          name: data.name,
          venue: data.venue,
          category: data.category,
          startsAt: data.startsAt,
          ticketPrice: new Prisma.Decimal(data.ticketPrice.toFixed(2)),
          seatsAvailable: data.seatsAvailable,
        },
      });
      return mapPrismaEvent(created);
    } catch (err) {
      if (isPrismaError(err, 'P2002')) {
        throw new ConflictError(`Event code "${data.code}" already exists`);
      }
      throw err;
    }
  }

  async findById(id: string): Promise<Event | null> {
    const found = await this.prisma.event.findUnique({ where: { id } });
    return found ? mapPrismaEvent(found) : null;
  }

  async findByCode(code: string): Promise<Event | null> {
    const found = await this.prisma.event.findUnique({ where: { code } });
    return found ? mapPrismaEvent(found) : null;
  }

  async listUpcoming(now: Date): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: { startsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(mapPrismaEvent);
  }

  async listAll(): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(mapPrismaEvent);
  }

  async search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    const andConditions: Prisma.EventWhereInput[] = [];
    const includePast = filters.includePast === true || filters.startDate !== undefined;

    if (!includePast) {
      andConditions.push({ startsAt: { gt: now } });
    }

    if (filters.q) {
      andConditions.push({
        OR: [
          { code: { contains: filters.q, mode: 'insensitive' } },
          { name: { contains: filters.q, mode: 'insensitive' } },
          { venue: { contains: filters.q, mode: 'insensitive' } },
          { category: { contains: filters.q, mode: 'insensitive' } },
        ],
      });
    }

    if (filters.name) {
      andConditions.push({ name: { contains: filters.name, mode: 'insensitive' } });
    }
    if (filters.venue) {
      andConditions.push({ venue: { contains: filters.venue, mode: 'insensitive' } });
    }
    if (filters.category) {
      andConditions.push({ category: { contains: filters.category, mode: 'insensitive' } });
    }
    if (filters.startDate) {
      andConditions.push({ startsAt: { gte: filters.startDate } });
    }
    if (filters.endDate) {
      andConditions.push({ startsAt: { lte: filters.endDate } });
    }
    if (filters.minPrice !== undefined) {
      andConditions.push({ ticketPrice: { gte: new Prisma.Decimal(filters.minPrice.toFixed(2)) } });
    }
    if (filters.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: { lte: new Prisma.Decimal(filters.maxPrice.toFixed(2)) } });
    }

    const rows = await this.prisma.event.findMany({
      where: andConditions.length > 0 ? { AND: andConditions } : {},
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(mapPrismaEvent);
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    try {
      const updateData: Prisma.EventUpdateInput = {
        ...(data.code !== undefined ? { code: data.code } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.venue !== undefined ? { venue: data.venue } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.startsAt !== undefined ? { startsAt: data.startsAt } : {}),
        ...(data.ticketPrice !== undefined
          ? { ticketPrice: new Prisma.Decimal(data.ticketPrice.toFixed(2)) }
          : {}),
        ...(data.seatsAvailable !== undefined ? { seatsAvailable: data.seatsAvailable } : {}),
      };

      const updated = await this.prisma.event.update({
        where: { id },
        data: updateData,
      });
      return mapPrismaEvent(updated);
    } catch (err) {
      if (isPrismaError(err, 'P2002')) {
        throw new ConflictError(`Event code "${data.code ?? ''}" already exists`);
      }
      if (isPrismaError(err, 'P2025')) {
        throw new NotFoundError('Event not found');
      }
      throw err;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
      return mapPrismaEvent(updated);
    } catch (err) {
      if (isPrismaError(err, 'P2025')) {
        throw new NotFoundError('Event not found');
      }
      throw err;
    }
  }

  async hasBookings(id: string): Promise<boolean> {
    const count = await this.prisma.booking.count({ where: { eventId: id } });
    return count > 0;
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (err) {
      if (isPrismaError(err, 'P2025')) {
        throw new NotFoundError('Event not found');
      }
      if (isPrismaError(err, 'P2003')) {
        throw new ConflictError('Cannot delete an event that has existing bookings');
      }
      throw err;
    }
  }
}

function isPrismaError(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}
