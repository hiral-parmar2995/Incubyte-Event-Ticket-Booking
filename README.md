# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD), clean layered architecture, and SOLID principles for the **Incubyte Software Craftsperson Apprentice** assessment.

## Project Demo

Watch the StagePass project demonstration:
[▶ Watch StagePass – Incubyte Assessment](https://youtu.be/hz98dmTANVE)

## Overview & Key Features

- **JWT Authentication & Role-Based Access Control (RBAC)**:
  - Secure user registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and signed JWTs.
  - Self-registration always assigns the `USER` role; admin operations are guarded by `requireAdmin` middleware.
- **Upcoming Events & Multi-Criteria Search**:
  - Protected event listing (`GET /api/events`) returning upcoming events ordered chronologically.
  - Flexible search (`GET /api/events/search`) supporting filtering by `name`, `venue`, `category`, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
- **Admin Event & Capacity Management**:
  - Admin-only creation, update, deletion, and seat additions (`POST /api/events/:id/add-seats`).
  - Enforces unique event codes (`409 Conflict` on duplicates) and guards against deleting events that have existing bookings.
- **Transactional Ticket Booking & Cancellation**:
  - Enforces whole-number ticket counts (`>= 1`), prevents booking past or sold-out events, and records the ticket price at the time of booking (`totalPrice = ticketPrice * tickets`).
  - Uses interactive PostgreSQL transactions (`prisma.$transaction`) with atomic conditional updates so concurrent requests cannot oversell seats or double-cancel a booking.
  - Users can view their booking history (`GET /api/bookings/me`) and cancel their own confirmed bookings before an event starts (`POST /api/bookings/:id/cancel`), automatically returning seats to the event.
- **Modern React + Tailwind SPA**:
  - Responsive UI with Sign In / Create Account tabs, filterable Upcoming Events grid, interactive Booking modal with live price calculation, My Bookings view, and an Admin Studio visible only to administrators.

## Technology Stack

- **Backend**: Node.js, TypeScript, Express 5, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database**: PostgreSQL with Prisma ORM (`@prisma/client`)
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`
- **Testing & CI**: Vitest, Supertest, React Testing Library, `jsdom`, GitHub Actions (`.github/workflows/ci.yml`)

## Architecture & Clean Code Structure

```text
├── .github/workflows/ci.yml        # Automated CI pipeline (Postgres + Backend + Frontend)
├── backend/
│   ├── prisma/
│   │   ├── migrations/             # PostgreSQL schema migrations
│   │   ├── schema.prisma           # User, Event, Booking data models
│   │   └── seed.ts                 # Idempotent demo seed (Admin, User, 6 events)
│   ├── src/
│   │   ├── domain/                 # Pure domain entities, repository interfaces, AppError hierarchy
│   │   ├── validators/             # Zod schemas for request validation & coercion
│   │   ├── services/               # Business rules (AuthService, EventService, BookingService)
│   │   ├── repositories/prisma/    # PostgreSQL repositories & atomic transactions
│   │   ├── http/                   # Controllers, Express routers, JWT/error middleware
│   │   ├── app.ts                  # Dependency-injected Express app factory
│   │   └── server.ts               # Runtime entrypoint & graceful shutdown
│   └── tests/
│       ├── fake/                   # In-memory test repositories for fast unit/HTTP tests
│       ├── unit/                   # Service, middleware, and schema unit tests
│       └── integration/            # Supertest API + live PostgreSQL concurrency tests
├── frontend/
│   └── src/
│       ├── api/client.ts           # Typed REST API client
│       ├── components/             # Modular UI components (AuthView, EventCard, BookModal, etc.)
│       ├── utils/format.ts         # Currency, date, and event-start helpers
│       └── test/App.test.tsx       # Component & user-flow tests
└─prompt/
│   ├── AI_chat_links.md            # Links to AI chat sessions (Claude , Google AI studio)
│   └── Antigravity.md              # Antigravity (Gemini) prompt log  
└── screenshots/                    # Application screenshots
```

**SOLID Design Highlights**:
- **Dependency Inversion**: `AuthService`, `EventService`, and `BookingService` depend on repository interfaces (`UserRepository`, `EventRepository`, `BookingRepository`) and an injectable `Clock`, enabling fast isolated unit tests with fakes alongside real PostgreSQL integration tests.
- **Single Responsibility**: Validation (`validators/`), HTTP transport (`http/`), domain business logic (`services/`), and persistence (`repositories/`) are cleanly separated.
- **Centralized Error Mapping**: Domain errors (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) and `ZodError` are translated uniformly by `errorHandler`.

## Local Setup & Running the Project

### Prerequisites

- **Node.js** `v20+` (tested on `v22.23.5`) and `npm`
- **PostgreSQL** `v14+` running locally (or via Docker) with a database created (e.g., `tickets`)

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from the example template:

```bash
cp .env.example .env
```

Update `backend/.env` with your PostgreSQL connection string and a JWT secret:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tickets?schema=public"
JWT_SECRET="replace-with-a-strong-random-secret"
PORT=4000
```

Apply database migrations, generate the Prisma client, and seed demo data:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

Start the backend API server:

```bash
npm run dev
```

The API will run at `http://localhost:4000` (health check: `GET /api/health`).

### 2. Frontend Setup

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The React SPA will run at `http://localhost:5173` and proxy `/api/*` requests to `http://localhost:4000`.

### Demo Credentials (Seeded)

| Role  | Email                  | Password    |
| ----- | ---------------------- | ----------- |
| User  | `asha@stagepass.dev`   | `User1234!` |
| Admin | `admin@stagepass.dev`  | `Admin123!` |

## API Endpoints Reference

| Method   | Endpoint                    | Access    | Description                                  |
| -------- | --------------------------- | --------- | -------------------------------------------- |
| `POST`   | `/api/auth/register`        | Public    | Register a new `USER` account                |
| `POST`   | `/api/auth/login`           | Public    | Authenticate and receive JWT + user profile  |
| `GET`    | `/api/auth/me`              | Protected | Fetch authenticated user's profile           |
| `GET`    | `/api/events`               | Protected | List all upcoming events                     |
| `GET`    | `/api/events/search`        | Protected | Filter by `name`, `venue`, `category`, date/price range |
| `POST`   | `/api/events`               | Admin     | Create a new event (unique `code` enforced)  |
| `PUT`    | `/api/events/:id`           | Admin     | Update event details                         |
| `DELETE` | `/api/events/:id`           | Admin     | Delete an event without existing bookings    |
| `POST`   | `/api/events/:id/add-seats` | Admin     | Increase `seatsAvailable` by `{ seats }`     |
| `POST`   | `/api/events/:id/book`      | Protected | Book `{ tickets }` for an upcoming event     |
| `GET`    | `/api/bookings/me`          | Protected | List the logged-in user's bookings           |
| `POST`   | `/api/bookings/:id/cancel`  | Protected | Cancel own confirmed booking & return seats  |

## Screenshots

### Authentication (Sign In / Create Account)
![Authentication Screen](screenshots/1-Login.png)
![Authentication Screen](screenshots/2-Register.png)

### Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](screenshots/3-Event-dashboard.png)
![Upcoming Events Dashboard](screenshots/4-Event_list.png)

### Book Tickets Modal
![Book Tickets Modal](screenshots/5-Event_booking.png)

### My Bookings & Cancellation
![My Bookings Page](screenshots/6-My_booking.png)

### Admin Studio (Create, Edit, Delete Events & Add Seats)
![Admin Studio](screenshots/7-Admin_dashboard.png)
![Admin Studio](screenshots/8-Admin_eventlist.png)

## Test Report

All automated unit, integration, PostgreSQL concurrency, and frontend SPA tests pass along with strict TypeScript type-checking and production builds.

### Backend (`cd backend && npm test && npm run typecheck`)

```text
 RUN  v5.1.2 D:/Personal/Incubyte-Event-Ticket-Booking/backend

 ✓ tests/unit/eventSchemas.test.ts (7 tests)
 ✓ tests/unit/authService.test.ts (2 tests)
 ✓ tests/unit/authServiceLogin.test.ts (3 tests)
 ✓ tests/unit/bookingService.test.ts (7 tests)
 ✓ tests/unit/authMiddleware.test.ts (5 tests)
 ✓ tests/integration/bookingRoutes.test.ts (3 tests)
 ✓ tests/unit/eventService.test.ts (6 tests)
 ✓ tests/integration/eventRoutes.test.ts (4 tests)
 ✓ tests/unit/authSchemas.test.ts (6 tests)
 ✓ tests/integration/authRoutes.test.ts (6 tests)
 ✓ tests/integration/prismaBooking.integration.test.ts (1 test)
   ✓ persists users, events, and bookings end-to-end and prevents concurrent overselling
 ✓ tests/unit/bookingSchemas.test.ts (2 tests)

 Test Files  12 passed (12)
      Tests  52 passed (52)

> backend@1.0.0 typecheck
> tsc --noEmit (0 errors)
```

### Frontend (`cd frontend && npm test && npm run typecheck && npm run build`)

```text
 RUN  v3.2.7 D:/Personal/Incubyte-Event-Ticket-Booking/frontend

 ✓ src/test/App.test.tsx (4 tests)

 Test Files  1 passed (1)
      Tests  4 passed (4)

> frontend@1.0.0 typecheck
> tsc --noEmit (0 errors)

> frontend@1.0.0 build
> tsc -b && vite build (succeeded)
```

## My AI Usage

### AI Tools Used
- **ChatGPT & Claude**: Used during initial project setup to brainstorm repository structure, Prisma schema modeling (`User`, `Event`, `Booking`), and initial TDD unit test drafts for authentication.
- **Antigravity (Gemini)**: Used inside a disciplined Red-Green-Refactor TDD loop to expand backend domain services, validation schemas, Express routes/middleware, PostgreSQL transactional repositories, React + Tailwind frontend components, automated tests, and the GitHub Actions CI workflow.


### How AI Was Used
1. **Test-First Workflow**: For every backend slice (`auth`, `events`, `bookings`) and the frontend SPA, failing tests were written and committed first (Red), followed by focused implementations to satisfy them (Green), and small structural cleanups (Refactor).
2. **Boilerplate & Scaffolding**: Used AI to scaffold Express controllers/routers, Zod schemas, Prisma mappers, Tailwind UI components, and Vitest/Supertest test fixtures.
3. **Verification & Live Browser Testing**: AI-assisted code was verified continuously with `tsc --noEmit`, Vitest unit/integration suites, live PostgreSQL concurrency tests, and end-to-end browser verification against the running servers.

### Reflection
AI significantly accelerated boilerplate creation (Prisma mappings, Zod coercion edge cases, and React Tailwind components), allowing more time to focus on domain invariants and architectural quality. At the same time, reviewing AI-generated code carefully was essential: for example, ensuring TypeScript `nodenext` ESM import extensions matched `tsconfig.json`, fixing ARIA `role="tab"` semantics so form controls remained uniquely accessible, and using atomic `prisma.$transaction` conditional updates (`updateMany` with `seatsAvailable >= tickets` and `status = 'CONFIRMED'`) to eliminate race conditions rather than relying on naive read-then-write checks.
