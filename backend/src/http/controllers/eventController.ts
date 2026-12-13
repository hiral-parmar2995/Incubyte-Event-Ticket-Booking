import type { Request, Response } from 'express';
import type { EventService } from '../../services/eventService.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../../validators/eventSchemas.js';
import { ValidationError } from '../../domain/errors.js';

export function requireParam(req: Request, key: string): string {
  const raw = req.params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new ValidationError(`Missing route parameter: ${key}`);
  }
  return value;
}

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
    const events = await this.eventService.listUpcomingEvents({ includePast });
    res.status(200).json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = searchEventsSchema.parse(req.query);
    const includePast = filters.includePast === true && req.user?.role === 'ADMIN';
    const events = await this.eventService.searchEvents({ ...filters, includePast });
    res.status(200).json({ events });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const input = createEventSchema.parse(req.body);
    const event = await this.eventService.createEvent(input);
    res.status(201).json({ event });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = requireParam(req, 'id');
    const input = updateEventSchema.parse(req.body);
    const event = await this.eventService.updateEvent(id, input);
    res.status(200).json({ event });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const id = requireParam(req, 'id');
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await this.eventService.addSeats(id, seats);
    res.status(200).json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const id = requireParam(req, 'id');
    await this.eventService.deleteEvent(id);
    res.status(204).send();
  };
}
