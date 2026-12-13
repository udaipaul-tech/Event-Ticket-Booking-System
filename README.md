# Meridian Box Office

A full-stack event ticket booking application built with TypeScript, Express, React, Tailwind CSS, SQLite, and Neon PostgreSQL. Users can discover events, reserve tickets, and manage bookings; administrators can manage events and ticket inventory.

## Features

- JWT authentication and role-based access for patrons and administrators.
- Event discovery with keyword, category, venue, date, and price filters.
- Event administration, including creation, updates, deletion, and seat replenishment.
- Ticket booking with inventory checks, price snapshots, and cancellation.
- Responsive React interface with event seating selection and digital booking passes.
- SQLite persistence for local development and Neon PostgreSQL for Vercel deployments.

## Technology

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite
- **Backend:** Node.js, Express, TypeScript
- **Databases:** SQLite (`better-sqlite3`) locally; Neon PostgreSQL in production
- **Authentication:** JWT and bcrypt
- **Testing:** Vitest, Supertest, React Testing Library, and PGlite

## Run Locally

### Requirements

- Node.js 20.19+ or 22.12+
- npm

### Install and start

```bash
npm install
npm run dev
```

The development server starts the Express API and React application at [http://localhost:3000](http://localhost:3000). Local development uses a file-backed database at `data/meridian.db`.

To customize local settings, copy `.env.example` to `.env`. The defaults work for local development; `JWT_SECRET` and `DATABASE_URL` are required for deployment, not for the local SQLite setup. The first administrator can be created through the application's setup flow.

### Checks

```bash
npm run lint
npm test
npm run test:coverage
npm run build
```

To run the production build locally:

```powershell
npm run build
$env:NODE_ENV = 'production'
npm start
```

## API

All API routes use the `/api` prefix.

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/public/events` | Public |
| `GET` | `/api/events` | Authenticated |
| `GET` | `/api/events/search` | Authenticated |
| `POST` | `/api/events` | Admin |
| `PUT`, `DELETE` | `/api/events/:id` | Admin |
| `POST` | `/api/events/:id/book` | Authenticated |
| `POST` | `/api/events/:id/add-seats` | Admin |
| `GET` | `/api/bookings/me` | Authenticated |
| `POST` | `/api/bookings/:id/cancel` | Booking owner |
| `GET` | `/api/health` | Public |

## Screenshots

### Featured event and premiere selector

![Featured event and premiere selector](docs/screenshots/event-catalog-premiere.png)

### Event discovery and filters

![Upcoming event grid and search filters](docs/screenshots/event-catalog-grid.png)

### Event catalog

![Meridian Box Office event catalog](docs/screenshots/event-catalog.png)

### Seating and booking

![Event seating selection and booking](docs/screenshots/seat-selection.png)

## Test Results

The current test report records **38 passing tests across 7 suites**. Coverage details and test cases are in [TEST_REPORT.md](./TEST_REPORT.md).

## Deploy to Vercel

The project is configured for Vercel with Neon PostgreSQL for persistent production data. SQLite is for local development only.

1. Create a Neon database and copy its pooled connection string.
2. Import this repository into Vercel. Use the repository root, the `Other` framework preset, and Node.js 22.x. The build command and output directory are configured in `vercel.json`.
3. Set these environment variables in Vercel:
   - `DATABASE_URL`: Neon connection string
   - `JWT_SECRET`: a strong, private random value
   - `ADMIN_SETUP_CODE`: optional administrator setup code
4. Deploy, then check `/api/health` and complete the initial administrator setup.

The Vercel function initializes the PostgreSQL schema and demo events. Do not commit environment secrets or local database files.

## My AI Usage

- **Google AI Studio (Gemini):** Assisted with planning, implementation, tests, security considerations, and frontend design. The supplied conversation files are in [`prompts/`](./prompts/).
- **Copilot SDK in VS Code:** Assisted with code changes, debugging, validation, and deployment preparation. The complete raw Copilot conversation export is not currently archived; it must be included before the assessment submission is transcript-complete.


AI assistance accelerated development and review. I checked generated and suggested changes against the application's requirements and automated tests rather than relying on AI output alone.
