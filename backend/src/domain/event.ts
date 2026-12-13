export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type CreateEventData = Omit<Event, 'id'>;

export interface UpdateEventData {
  code?: string | undefined;
  name?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  startsAt?: Date | undefined;
  ticketPrice?: number | undefined;
  seatsAvailable?: number | undefined;
}

export interface EventSearchFilters {
  q?: string | undefined;
  name?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  includePast?: boolean | undefined;
}

export interface EventRepository {
  create(data: CreateEventData): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  listUpcoming(now: Date): Promise<Event[]>;
  listAll(): Promise<Event[]>;
  search(filters: EventSearchFilters, now: Date): Promise<Event[]>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  addSeats(id: string, seats: number): Promise<Event>;
  hasBookings(id: string): Promise<boolean>;
  delete(id: string): Promise<void>;
}
