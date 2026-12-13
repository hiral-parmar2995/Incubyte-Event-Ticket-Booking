import { Router, type RequestHandler } from 'express';
import { BookingController } from '../controllers/bookingController.js';
import type { BookingService } from '../../services/bookingService.js';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const controller = new BookingController(bookingService);

  router.use(authenticate);

  router.get('/me', controller.listMine);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
