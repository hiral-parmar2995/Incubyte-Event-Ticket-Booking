import { Router, type RequestHandler } from 'express';
import { EventController } from '../controllers/eventController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import type { EventService } from '../../services/eventService.js';

export function createEventRouter(
  eventService: EventService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const controller = new EventController(eventService);

  router.use(authenticate);

  router.get('/', controller.list);
  router.get('/search', controller.search);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);

  return router;
}
