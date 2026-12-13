# Test Suite & Coverage Execution Report

- **Runner**: Vitest `v5.1.2` + Supertest (isolated SQLite via `better-sqlite3` and PostgreSQL-compatible integration via PGlite) + React Testing Library (`jsdom`)
- **Commands**: `npm test` / `npm run test:coverage`
- **Status**: **All 7 Test Suites Passed (38 / 38 Tests Green)**
- **Total Duration**: `16.33s` (with `v8` coverage instrumentation)

---

## Suite Summary

| Test File | Scope | Passed | Failed |
| --- | --- | --- | --- |
| `tests/auth.test.ts` | Registration, Login, JWT Verification, Privilege Escalation Guard, Admin Code Guard, One-Time Admin Setup | 7 | 0 |
| `tests/events.test.ts` | Protected Routes, Single-Event Lookup, Admin RBAC, Unique Event Codes, Upcoming Filter, Multi-Criteria Search, Seat Replenishment | 7 | 0 |
| `tests/bookings.test.ts` | Atomic Ticket Booking, Price Snapshot, Ticket Count & Capacity Validation, Concurrent Final-Seat Booking, Past Event Rejection, Ownership & Single Cancellation | 6 | 0 |
| `tests/edgeCases.test.ts` | Structured JSON 404, SQL LIKE Wildcard Escaping, Strict Numeric Type Checks, Malformed/Missing IDs | 4 | 0 |
| `tests/securityAndDeletion.test.ts` | Confirmed-Booking Deletion Guard (`409`), Hardened HTTP Security Headers, Auth Rate Limiting (`429` + `Retry-After`) | 3 | 0 |
| `tests/components.test.tsx` | React Component Contracts (`HeroSection`, `EventCard`, `SearchFilterBar`, `BookingModal`, `VenueSeatingPreview`, `TicketPassCard`, `ComparisonModal`, `MyBookingsView`, `AdminDeskView`) | 10 | 0 |
| `tests/postgres.test.ts` | PostgreSQL schema initialization, case-insensitive unique event codes, booking/cancellation persistence, and one-seat concurrent booking contention (PGlite) | 1 | 0 |
| **Total** | **Full-Stack Backend REST API + Frontend + PostgreSQL-compatible integration** | **38** | **0** |

---

## Code Coverage Summary (`@vitest/coverage-v8`)

| Module Group | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| `src/server/routes` | `92.23%` | `59.37%` | `100.00%` | `92.23%` |
| `src/server/repositories` | `88.88%` | `81.11%` | `93.54%` | `88.65%` |
| `src/server/middleware` | `78.84%` | `60.00%` | `87.50%` | `80.00%` |
| `src/server/services` | `76.05%` | `71.64%` | `96.42%` | `76.05%` |
| `src/server` (`app.ts`) | `75.67%` | `36.36%` | `80.00%` | `75.67%` |
| `src/components` | `62.38%` | `55.45%` | `51.39%` | `63.46%` |
| `src/lib` | `49.54%` | `36.42%` | `47.82%` | `53.07%` |
| **All Tracked Files** | **`67.63%`** | **`57.53%`** | **`63.12%`** | **`69.15%`** |

---

## Detailed Case Breakdown

### 1. Authentication & Admin Bootstrap (`tests/auth.test.ts`)
- `✓` Registers a standard user and returns a JWT token without exposing password hash
- `✓` Ignores client-supplied `role=admin` on public registration to prevent privilege escalation
- `✓` Rejects duplicate email registration with `409 Conflict`
- `✓` Logs in an existing user and rejects wrong password with `401 Unauthorized`
- `✓` Allows one-time first-run admin setup and locks permanently afterwards (`403 Forbidden`)
- `✓` Protects `/api/auth/me` with JWT Bearer token
- `✓` Rejects non-empty `adminCode` with `403` when `ADMIN_SETUP_CODE` is not configured

### 2. Events Management & Search (`tests/events.test.ts`)
- `✓` Rejects unauthenticated access to protected event endpoints with `401 Unauthorized`
- `✓` Forbids non-admin users from creating, updating, deleting, or adding seats to events (`403 Forbidden`)
- `✓` Enforces unique event codes on creation and update (case-insensitive, `409 Conflict`)
- `✓` Lists only upcoming events in `GET /api/events` ordered chronologically
- `✓` Supports searching events by name, venue, category, date range, and price range (`GET /api/events/search`)
- `✓` Allows admin to update, add seats (rejecting non-whole numbers), and delete an event
- `✓` Retrieves a single event by ID (`GET /api/events/:id`) for authenticated users and validates missing/malformed IDs

### 3. Bookings & Cancellation Business Rules (`tests/bookings.test.ts`)
- `✓` Books tickets, atomically decrements available seats, and captures `ticketPrice` snapshot at booking time
- `✓` Rejects non-whole, zero, negative, or over-capacity ticket counts without modifying `seatsAvailable`
- `✓` Allows only one of two concurrent customers to book the final seat without overselling inventory
- `✓` Rejects booking tickets for an event whose date and time have passed
- `✓` Allows only the booking owner to cancel (`403` for other users), restores seats, and prevents double cancellation (`400`)
- `✓` Forbids cancelling a booking after the event has already started

### 4. API Hardening & Edge Cases (`tests/edgeCases.test.ts`)
- `✓` Returns structured JSON `404` for unknown `/api/*` routes
- `✓` Escapes SQL `LIKE` wildcard characters (`%`, `_`) in event search queries
- `✓` Rejects coerced boolean or empty-string values in event creation and `add-seats`
- `✓` Returns `400` for malformed IDs and `404` for missing event or booking records

### 5. Safe Deletion, Security Headers & Rate Limiting (`tests/securityAndDeletion.test.ts`)
- `✓` Blocks deleting an event with active confirmed bookings (`409 Conflict`) and permits deletion once all bookings are cancelled
- `✓` Sets hardened HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-XSS-Protection`, `Permissions-Policy`) while keeping iframe preview compatibility
- `✓` Enforces sliding-window rate limiting on authentication routes with `429 Too Many Requests` and `Retry-After` header

### 6. Frontend Component Contracts (`tests/components.test.tsx`)
- `✓` Renders `EventCard` with enabled `Book` control, disables `Sold Out` / `Started` states, and invokes watchlist save & comparison toggles
- `✓` Cycles spotlighted events interactively in `HeroSection` via stage arrows and playbill switcher rail and inspects seating
- `✓` Updates category tabs, `Saved (2)` watchlist filter toggle, sort selector, schedule layout toggle, and advanced search criteria in `SearchFilterBar`
- `✓` Allows selecting a single middle seat (`C4`) without mutating ticket quantity (`1` ticket / `$95.00`), supports `Auto-Pick Best` reset, and updates the live stage sightline preview
- `✓` Prompts `Sign In to Book` for guests, supports seating zone preview, and renders the `MERIDIAN-*` digital ticket pass with seat assignment upon booking in `BookingModal`
- `✓` Disables booking submission inside `BookingModal` when an event is sold out
- `✓` Renders side-by-side event comparison matrix in `ComparisonModal` and triggers direct seating inspection
- `✓` Toggles inline digital pass stub and executes two-step booking cancellation in `MyBookingsView`
- `✓` Surfaces `409 Conflict` deletion errors cleanly and verifies `+ Seats` replenishment in `AdminDeskView`
- `✓` Preserves all 8 seeded artwork presets and validates event date/time inputs in `AdminDeskView`

### 7. PostgreSQL-Compatible Persistence (`tests/postgres.test.ts`)
- `✓` Initializes the PostgreSQL schema and demo catalog using PGlite
- `✓` Rejects a case-insensitive duplicate event code
- `✓` Persists a ticket booking and restores inventory on cancellation
- `✓` Sends two booking requests for the final seat and allows only one to succeed
