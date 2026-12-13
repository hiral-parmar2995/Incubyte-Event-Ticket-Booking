import { Router, type RequestHandler } from 'express';
import { AuthController } from '../controllers/authController.js';
import type { AuthService } from '../../services/authService.js';

export function createAuthRouter(
  authService: AuthService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const controller = new AuthController(authService);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.get('/me', authenticate, controller.me);

  return router;
}
