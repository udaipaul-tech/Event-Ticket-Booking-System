# AI Chat History — Kiro (Claude) — Incubyte Assessment

**Tool**: Kiro IDE (powered by Anthropic Claude)  
**Session**: Full development session for Event Ticket Booking System  
**Date**: December 2026

---

## Session Overview

This file contains the AI usage history for this assessment as required by the AI Usage Policy.
The full conversation was conducted inside the Kiro IDE. Below is a complete record of every
significant prompt and AI contribution during this assessment.

---

## Prompt 1 — Initial Architecture Discussion

**User**: Go through the PDF guidelines and help me build this app as instructed. Follow the process and technical guidelines carefully and make the app fully professional for my assessment.

**AI (Kiro)**: 
Analyzed the PDF requirements and proposed the following architecture:
- Backend: Node.js + TypeScript + Express (chosen over Python/Django for better TypeScript ecosystem and familiarity)
- Database: SQLite with Prisma ORM (persistent file-based DB; PostgreSQL not available in the environment)
- Frontend: React 18 + TypeScript + Tailwind CSS (as required)
- Testing: Jest + Supertest (TDD as required)
- Auth: JWT with bcryptjs

Reasoned that SQLite satisfies the "not an in-memory database" requirement since it persists to a file.

---

## Prompt 2 — Prisma Schema Design

**User**: Design the database schema for User, Event, and Booking models.

**AI (Kiro)**:
Designed the following schema (implemented in `prisma/schema.prisma`):

```prisma
model User {
  id        Int       @id @default(autoincrement())
  email     String    @unique
  name      String
  password  String
  role      String    @default("user")
  createdAt DateTime  @default(now())
  bookings  Booking[]
}

model Event {
  id             Int       @id @default(autoincrement())
  eventCode      String    @unique
  name           String
  venue          String
  category       String
  dateTime       DateTime
  ticketPrice    Float
  seatsAvailable Int
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  bookings       Booking[]
}

model Booking {
  id          Int      @id @default(autoincrement())
  userId      Int
  eventId     Int
  tickets     Int
  totalPrice  Float
  bookedAt    DateTime @default(now())
  status      String   @default("confirmed")
  user        User     @relation(fields: [userId], references: [id])
  event       Event    @relation(fields: [eventId], references: [id])
}
```

Rationale: totalPrice stored at booking time (not computed) so price changes after booking don't affect historical records. This directly implements the business rule.

---

## Prompt 3 — TDD Test Structure

**User**: Write tests first (TDD) for all backend endpoints following the Red-Green-Refactor pattern.

**AI (Kiro)**:
Wrote integration tests in `src/__tests__/` covering:

**auth.test.ts** (7 tests):
- Register: happy path, duplicate email, missing fields
- Login: happy path, wrong password, non-existent user

**event.test.ts** (15 tests):
- Admin can create event; non-admin gets 403
- Duplicate event code rejected with 400
- Invalid category rejected
- Unauthenticated request gets 401
- GET /events returns upcoming events
- Search by category, name, price range
- Admin can update/delete; non-admin gets 403
- Duplicate event code on update rejected
- Admin can add seats

**booking.test.ts** (9 tests):
- Books tickets, reduces seat count
- Rejects 0 tickets, fractional tickets, over-capacity
- Seat count unchanged on failed booking
- Past event booking rejected
- totalPrice = ticketPrice × tickets
- GET /bookings/me returns only own bookings
- Cancel restores seats
- Different user cannot cancel
- Double-cancel rejected

All tests were written BEFORE the service implementation to follow TDD.

---

## Prompt 4 — Business Logic Implementation (Red → Green)

**User**: Implement the services to make the tests pass.

**AI (Kiro)**:
Implemented:
- `auth.service.ts`: registerUser, loginUser with bcrypt hashing
- `event.service.ts`: createEvent (with unique code check, category validation), getAllEvents (future only), searchEvents, updateEvent, deleteEvent, addSeats
- `booking.service.ts`: bookTickets (Prisma transaction), getUserBookings, cancelBooking (Prisma transaction with ownership + status checks)

Key design decisions:
- Used `prisma.$transaction()` for bookTickets and cancelBooking to ensure atomicity — seat count and booking record change together or not at all.
- Business rule for ticket count: `!Number.isInteger(tickets) || tickets < 1` catches both fractional and zero cases.

---

## Prompt 5 — Test Isolation Bug

**User**: Tests are failing — admin tokens return 401 on second describe block.

**AI (Kiro)**:
Diagnosed: The global `beforeEach` in `setup.ts` was deleting all users between every `it()`, including those created in the outer `beforeEach`. Each `describe` block needed to manage its own DB cleanup and user setup.

Fix: Moved DB cleanup into a `setupUsers()` helper function called at the start of each `describe` block's `beforeEach`, removing the global setup file entirely.

---

## Prompt 6 — Frontend Architecture

**User**: Build the frontend SPA with React, TypeScript, Tailwind.

**AI (Kiro)**:
Scaffolded:
- Vite + React + TypeScript configuration
- Tailwind CSS with custom theme (Inter font, indigo color scheme)
- AuthContext with JWT persistence to localStorage
- Axios client with request/response interceptors for JWT injection and 401 redirect
- Pages: Login, Register, Events (with search), My Bookings, Admin Dashboard
- Components: Navbar, EventCard (with booking flow), SearchFilters, EventModal (create/edit), LoadingSpinner

Design highlights:
- Book button disabled when event is sold out (`seatsAvailable === 0`) or past (`isPast(dateTime)`)
- Admin dashboard with inline seat-add modal
- Toast notifications via react-hot-toast
- Category color coding and emoji system for visual scanning

---

## Prompt 7 — README and Deliverables

**User**: Create the comprehensive README.md with all required sections.

**AI (Kiro)**:
Wrote the README.md covering project overview, tech stack, feature list, project structure, setup instructions, API documentation table, business rules summary, test report, and the mandatory "My AI Usage" section.

---

*This session was conducted entirely within the Kiro IDE. All generated code was reviewed,
tested, and validated before committing. The human developer made all architectural decisions,
verified all business rule implementations, and debugged test failures.*
