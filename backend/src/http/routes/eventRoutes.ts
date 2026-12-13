import { Router, type RequestHandler } from 'express';
import { EventController } from '../controllers/eventController.js';
import { BookingController } from '../controllers/bookingController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import type { EventService } from '../../services/eventService.js';
import type { BookingService } from '../../services/bookingService.js';

export function createEventRouter(
  eventService: EventService,
  authenticate: RequestHandler,
  bookingService?: BookingService,
): Router {
  const router = Router();
  const controller = new EventController(eventService);

  router.use(authenticate);

  router.get('/', controller.list);
  router.get('/search', controller.search);
  router.get('/:id', controller.getById);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);

  if (bookingService) {
    const bookingController = new BookingController(bookingService);
    router.post('/:id/book', bookingController.book);
  }

  return router;
}
