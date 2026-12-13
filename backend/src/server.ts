import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { BcryptPasswordHasher, JwtTokenSigner } from './domain/security.js';
import { createRepositoryBundle } from './repositories/repositoryFactory.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';

function resolveStaticDir(): string | undefined {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(currentDir, '../../frontend/dist'),
    path.resolve(process.cwd(), 'frontend/dist'),
    path.resolve(process.cwd(), '../frontend/dist'),
  ];
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));
}

const port = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  console.warn('[StagePass] JWT_SECRET not set — using local development secret');
}
const effectiveJwtSecret = jwtSecret || 'stagepass-ai-studio-dev-secret';

const repositories = await createRepositoryBundle();

const authService = new AuthService(
  repositories.userRepo,
  new JwtTokenSigner(effectiveJwtSecret),
  new BcryptPasswordHasher(),
);
const eventService = new EventService(repositories.eventRepo);
const bookingService = new BookingService(repositories.bookingRepo, repositories.eventRepo);
const staticDir = resolveStaticDir();

const app = createApp({
  authService,
  eventService,
  bookingService,
  jwtSecret: effectiveJwtSecret,
  staticDir,
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Event Ticket Booking app listening on http://0.0.0.0:${port} (store: ${repositories.mode})`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await repositories.disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
