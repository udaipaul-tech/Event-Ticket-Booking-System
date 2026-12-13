# Meridian Box Office — Event Ticket Booking System

Meridian Box Office is a full-stack Event Ticket Booking System built with **TypeScript**, **Express**, **SQLite (`better-sqlite3`)**, **React 19**, and **Tailwind CSS v4**. Engineered using strict **Test-Driven Development (TDD)** and **SOLID** backend architecture, it supports JWT authentication, role-based access control (Patron & Administrator), multi-criteria event discovery, interactive venue seat placement, atomic ticket reservations, and pre-curtain booking cancellations.

---

## Key Features

### Backend REST API (`/api/*`)
- **Health & Persistent SQLite Storage**: `GET /api/health` readiness check plus relational SQLite schema (`users`, `events`, `bookings`) with foreign-key constraints, WAL journaling, automatic demo catalog seeding, and atomic transactions (`data/meridian.db`).
- **Authentication & Role-Based Access**:
  - `POST /api/auth/register` & `POST /api/auth/login` with `bcryptjs` password hashing and `JWT` Bearer tokens (ignores client-supplied `role` values on public registration).
  - `GET /api/auth/me` — Returns the authenticated patron or admin profile.
  - `GET /api/auth/admin-status` & `POST /api/auth/setup-admin` — One-time first-run administrator bootstrap (locks permanently once an admin exists), plus optional `ADMIN_SETUP_CODE` environment variable validation.
- **Event Catalog & Search**:
  - `GET /api/public/events` — Read-only public storefront endpoint listing upcoming events for guests while keeping all booking, patron account, and administrative endpoints authenticated.
  - `GET /api/events` & `GET /api/events/:id` — Chronological upcoming event listing and single-event detail lookup (JWT protected).
  - `GET /api/events/search` — Multi-criteria filtering by keyword (`q`), `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats` — Admin-only endpoints enforcing case-insensitive unique event codes, whole-number seat validation, and `409 Conflict` deletion protection when active confirmed bookings exist.
- **Security Hardening**:
  - Sliding-window rate limiting on `/api/auth/login`, `/api/auth/register`, and `/api/auth/setup-admin` returning `429 Too Many Requests` with `Retry-After`.
  - Baseline HTTP security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-XSS-Protection`, `Permissions-Policy`) and SQL `LIKE` wildcard escaping (`%`, `_`).
- **Bookings & Cancellations (Protected)**:
  - `POST /api/events/:id/book` — Atomically decrements `seatsAvailable`, rejects non-whole/zero/over-capacity/past-event requests without modifying inventory, and snapshots `totalPrice = ticketPrice * tickets`.
  - `GET /api/bookings/me` — Lists the authenticated user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` — Enforces booking ownership, prevents double cancellation, blocks cancellation after event start time, and atomically restores seats to inventory.

### Frontend Single-Page Application
- **Obsidian & Electric Cobalt Editorial Interface**: Styled with an Obsidian (`#070B14`) stage hero and header, Cool Alabaster (`#F5F7FB`) main canvas, Electric Cobalt Blue (`#2563EB`) primary actions, and **Bricolage Grotesque**, **Plus Jakarta Sans**, and **JetBrains Mono** (`tabular-nums`) typography.
- **Interactive Premiere Showcase & Mobile Rail**: Cursor-reactive ambient lighting, architectural hairline metadata ledger, keyboard (`ArrowLeft` / `ArrowRight`) + button carousel navigation, pause/play toggle, and a horizontally swipeable mobile / 5-column desktop premiere switcher rail.
- **Proportional Discovery, Watchlist & Comparison Tray**: Category tabs, keyword/venue/date/price search filters, grid (`4:3` cards with hairline inventory meter) and perforated schedule list views, persistent **Saved Watchlist** (`Saved (N)`), and a floating **Side-by-Side Event Comparison Tray** (compare up to 3 shows).
- **Auditorium Seating Map & Stage Sightline Preview**: Center-aisle auditorium matrix separating Orchestra and Mezzanine Terrace tiers, single-seat click-to-swap without changing ticket count, `"Auto-Pick Best"` reset, and live SVG **Stage Sightline Preview** reacting to hovered/selected seats.
- **Digital Pass & Two-Step Cancellation**: Slide-over booking drawer with sticky mobile checkout bar, printable/copyable notched `MERIDIAN-*` digital pass stub, `My Bookings` ledger with two-step cancellation confirmation, and dedicated **Box Office Admin Desk**.

---

## Local Setup & Running

### Prerequisites
- Node.js `v20.19+` or `v22.12+` (verified on `v22.23.5`)
- npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `.env` if you want to customize runtime variables (`.env` is gitignored and never committed):
```powershell
Copy-Item .env.example .env
```
- `PORT` (defaults to `3000`) & `DATABASE_PATH` (defaults to `./data/meridian.db`).
- `JWT_SECRET` (optional in local dev; recommended for persistent token verification across server restarts).
- `ADMIN_SETUP_CODE` (optional): Server-side code permitting additional admin registrations; when unset, the UI exposes a one-time **Admin Setup** flow if no admin exists yet.

### 3. Run the Application (Backend + Frontend on Port 3000)
```bash
npm run dev
```
Express mounts Vite middleware in development and serves both the API and UI at `http://localhost:3000`.

### 4. Type-Check, Production Build & Start
```bash
npm run lint
npm run build
```

In PowerShell, start the built app in production mode with:
```powershell
$env:NODE_ENV = 'production'
npm start
```

### 5. Run Automated Tests & Coverage
```bash
npm test
npm run test:coverage
```

---

## Architecture Overview (SOLID Principles)

- `src/server/db/database.ts`: SQLite connection factory, schema creation, and initial demo catalog seeding.
- `src/server/repositories/`: Single-responsibility data access layers (`userRepository.ts`, `eventRepository.ts`, `bookingRepository.ts`) using parameterized SQL queries and atomic transactions.
- `src/server/services/`: Business rule enforcement (`authService.ts`, `eventService.ts`, `bookingService.ts`).
- `src/server/routes/` & `src/server/middleware/`: Express HTTP controllers, JWT/RBAC guards, security headers, and auth rate limiting decoupled via `createApp(db)` for isolated integration testing.
- `src/components/` & `src/lib/`: Modular React UI components, `apiClient.ts`, `formatters.ts`, and `seating.ts` allocation/sightline logic.

---

## Test Report

All **6 test suites (36 / 36 tests)** pass across backend Supertest + SQLite API specs and frontend React Testing Library contracts. Detailed case breakdowns and `@vitest/coverage-v8` metrics are documented in [`TEST_REPORT.md`](./TEST_REPORT.md).

---

## Screenshots

Captured from the running application at `http://localhost:3000`.

### Event catalog

![Meridian event catalog with featured show and upcoming events](docs/screenshots/event-catalog.png)

### Interactive seating and booking

![Event details drawer with interactive seating map and ticket summary](docs/screenshots/seat-selection.png)

---

## Uploading to GitHub & Assessment Submission

The project has been pushed to [udaipaul-tech/Event-Ticket-Booking-System](https://github.com/udaipaul-tech/Event-Ticket-Booking-System) on the `master` branch. The repository ignores `node_modules/`, build output, coverage, local databases, and environment files other than `.env.example`.

### Submission Checklist
1. **Verify Type-Check, Build & Tests**:
   ```bash
   npm run lint
   npm run build
   npm test
   ```
2. **AI chat histories**:
   - The two user-provided Gemini transcripts are archived in [`prompts/gemini-full-chat.txt`](./prompts/gemini-full-chat.txt) and [`prompts/gemini-session-2.txt`](./prompts/gemini-session-2.txt).
   - The complete Copilot session history is not included. Since Copilot was also used, this transcript requirement remains incomplete; do not claim that every session history is present.
   - Kiro was not used for this assessment.
   - Commit all files with accurate co-author trailers for the AI tools that contributed to that commit.
3. **Screenshots**:
   - The event catalog and seating workflow screenshots are included under `docs/screenshots/`.

To push future changes to the configured remote:
```bash
git push -u origin HEAD
```

### Alternative — Create & Verify a Git Bundle
If submitting offline as a single archive file:
```bash
git status
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle
```

---

## My AI Usage

### AI Usage Policy & Attribution Compliance
- **Prompt Archive**: Unedited AI transcripts belong in [`prompts/`](./prompts/) without manual editing or summarization.
- **Git Commit Attribution**: The existing TDD commits identify Gemini AI; their incorrect Kiro trailers were corrected in the local history. Every AI-assisted commit must include the relevant tool-specific co-author trailer.
- **Security & Secret Hygiene**: No API keys, JWT secrets, or local database snapshots are committed; runtime configuration is documented in [`.env.example`](./.env.example).
- **Prompt archive status**: The user-provided Gemini history is preserved in [`prompts/gemini-full-chat.txt`](./prompts/gemini-full-chat.txt), and a second Gemini transcript was saved separately in [`prompts/gemini-session-2.txt`](./prompts/gemini-session-2.txt). Kiro was not used. A complete Copilot transcript is still missing; do not submit until every Copilot session is archived in full.

### AI Tools Used
- **Google AI Studio (Gemini)**: Used across architecture planning, TDD test authoring, backend API implementation, security hardening, and responsive frontend UI engineering.
- **Copilot SDK in VS Code**: Used in this final verification pass to review requirement readiness, fix a fresh-install dependency conflict and TypeScript project scope, and run tests, type-checking, coverage, and a production build.

### How AI Was Used
1. **Architecture & Schema Planning**: Structured the backend into clean repository, service, middleware, and route layers following SOLID principles, and designed the SQLite relational schema with atomic transactions for seat inventory.
2. **Test-Driven Development (Red-Green-Refactor)**: Authored Vitest + Supertest backend specs (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`, `tests/edgeCases.test.ts`, `tests/securityAndDeletion.test.ts`) and React Testing Library component specs (`tests/components.test.tsx`) to enforce every functional and security rule.
3. **Frontend Design & UX Engineering**: Built the React 19 + TypeScript UI (`HeroSection`, `SearchFilterBar`, `EventCard`, `BookingModal`, `VenueSeatingPreview`, `TicketPassCard`, `ComparisonTrayModal`, `MyBookingsView`, `AdminDeskView`) using an Obsidian and Electric Cobalt Blue design system, `Bricolage Grotesque` typography, responsive mobile rails, the `seating.ts` sightline engine, and generated venue artwork (`src/assets/images/`).
4. **Security & Verification**: Audited JWT handling (kept strictly in React memory), `bcryptjs` hashing, parameterized SQL queries, auth rate limiting, security headers, confirmed-booking deletion guards, and ran full test/coverage/type-check verification (`36/36` tests green, `tsc --noEmit` clean).
5. **Final Verification**: Used Copilot SDK to identify an npm peer-dependency conflict between Vite and esbuild, align the declared versions and supported Node runtime, exclude the separate legacy apps from the root TypeScript check, and verify the current root app with its automated suites and production build.

### Reflection on AI Impact
Applying AI within a structured Red-Green-Refactor workflow accelerated full-stack delivery while keeping business rules anchored in deterministic automated tests. AI-assisted implementation and iterative UI reviews helped refine architecture and usability; final verification also surfaced install and type-check configuration problems that passed unnoticed in the existing test report. The reported implementation and fixes were checked against the automated tests, type-check, and production build. The complete Copilot transcript is still required before submission.
