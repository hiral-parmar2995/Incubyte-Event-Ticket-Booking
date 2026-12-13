import type { Request, Response } from 'express';
import type { BookingService } from '../../services/bookingService.js';
import { bookTicketsSchema } from '../../validators/bookingSchemas.js';
import { requireAuthUser, requireParam } from '../utils/request.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const user = requireAuthUser(req);
    const eventId = requireParam(req, 'id');
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await this.bookingService.bookTickets(user.id, eventId, tickets);
    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const user = requireAuthUser(req);
    const bookings = await this.bookingService.listUserBookings(user.id);
    res.status(200).json({ bookings });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const user = requireAuthUser(req);
    const bookingId = requireParam(req, 'id');
    const booking = await this.bookingService.cancelBooking(user.id, bookingId);
    res.status(200).json({ booking });
  };
}
