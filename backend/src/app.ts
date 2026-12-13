import express, { type Express } from 'express';
import cors from 'cors';
import type { AuthService } from './services/authService.js';
import type { EventService } from './services/eventService.js';
import type { BookingService } from './services/bookingService.js';
import { createAuthenticateMiddleware } from './http/middleware/authMiddleware.js';
import { errorHandler } from './http/middleware/errorHandler.js';
import { createAuthRouter } from './http/routes/authRoutes.js';
import { createEventRouter } from './http/routes/eventRoutes.js';
import { createBookingRouter } from './http/routes/bookingRoutes.js';

export interface AppDependencies {
  authService: AuthService;
  eventService?: EventService;
  bookingService?: BookingService;
  jwtSecret: string;
}

/**
 * Builds the Express application with injected services for testability and clean separation.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  const authenticate = createAuthenticateMiddleware(deps.jwtSecret);

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(deps.authService, authenticate));

  if (deps.eventService) {
    app.use('/api/events', createEventRouter(deps.eventService, authenticate, deps.bookingService));
  }

  if (deps.bookingService) {
    app.use('/api/bookings', createBookingRouter(deps.bookingService, authenticate));
  }

  app.use(errorHandler);

  return app;
}
