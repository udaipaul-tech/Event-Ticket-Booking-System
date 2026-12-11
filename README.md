# TicketHub — Event Ticket Booking System

A full-stack event ticket booking platform built with **Node.js/TypeScript**, **Express**, **Prisma + SQLite**, **React**, and **Tailwind CSS**. Built as an Incubyte TDD Kata assessment.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Features](#features)
4. [Project Structure](#project-structure)
5. [Setup & Running Locally](#setup--running-locally)
6. [API Documentation](#api-documentation)
7. [Business Rules](#business-rules)
8. [Test Report](#test-report)
9. [My AI Usage](#my-ai-usage)

---

## Project Overview

TicketHub is a full-stack SPA that allows:

- **Users** to browse upcoming events, book tickets, view their bookings, and cancel them before the event starts.
- **Admins** to create, update, and delete events, add seats, and manage the event catalogue.

---

## Tech Stack

| Layer        | Technology                                   |
|--------------|----------------------------------------------|
| Backend      | Node.js 20, TypeScript 5, Express 4          |
| ORM          | Prisma 5 (SQLite — file-based persistent DB) |
| Auth         | JWT (jsonwebtoken + bcryptjs)                |
| Testing      | Jest 29 + Supertest + ts-jest                |
| Frontend     | React 18, TypeScript 5, Vite 6               |
| Styling      | Tailwind CSS 3                               |
| Routing      | React Router DOM 6                           |
| HTTP Client  | Axios                                        |

---

## Features

### Backend API
- ✅ User registration & login with JWT authentication
- ✅ Role-based access control (user / admin)
- ✅ Full CRUD for events (admin only for mutations)
- ✅ Event search by name, venue, category, date range, price range
- ✅ Ticket booking with atomic seat decrement (Prisma transactions)
- ✅ Booking cancellation with seat restoration
- ✅ All 5 business rules enforced (see below)

### Frontend SPA
- ✅ Login & registration forms
- ✅ Event dashboard with live search & filters
- ✅ Book button with ticket selector (disabled when sold out / past)
- ✅ My Bookings page with cancel button
- ✅ Admin dashboard: create, edit, delete events & add seats
- ✅ Responsive design, toast notifications, loading states

---

## Project Structure

```
Event Ticket Booking System/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma         # DB schema
│   │   └── migrations/           # Migration history
│   ├── src/
│   │   ├── __tests__/            # TDD test suites
│   │   │   ├── auth.test.ts
│   │   │   ├── event.test.ts
│   │   │   └── booking.test.ts
│   │   ├── controllers/          # Request handlers
│   │   ├── services/             # Business logic (pure functions)
│   │   ├── middleware/           # Auth, error handling
│   │   ├── routes/               # Express routers
│   │   ├── utils/                # Prisma client, JWT helpers
│   │   ├── types/                # Shared TypeScript types
│   │   ├── app.ts                # Express app setup
│   │   ├── server.ts             # HTTP server entry
│   │   └── seed.ts               # DB seeder
│   ├── .env.test                 # Test environment (safe to commit)
│   ├── jest.config.js
│   ├── jest.setup.js
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                  # Axios API clients
│   │   ├── components/           # Reusable React components
│   │   ├── context/              # AuthContext (React Context)
│   │   ├── pages/                # Page-level components
│   │   ├── types/                # TypeScript interfaces
│   │   ├── utils/                # Date, price, category helpers
│   │   ├── App.tsx               # Router + layout
│   │   └── main.tsx              # Entry point
│   ├── tailwind.config.js
│   └── vite.config.ts
├── prompts/                      # AI chat history (assessment requirement)
└── README.md
```

---

## Setup & Running Locally

### Prerequisites

- Node.js 20+
- npm 10+

### 1. Clone / extract the repository

```bash
cd "Event Ticket Booking System"
```

### 2. Backend setup

```bash
cd backend

# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations (creates dev.db)
npx prisma migrate dev

# Seed with demo data
npm run db:seed

# Start the dev server (http://localhost:5000)
npm run dev
```

### 3. Frontend setup

```bash
cd ../frontend

# Install dependencies
npm install

# Start the dev server (http://localhost:5173)
npm run dev
```

The frontend proxies `/api/*` requests to `http://localhost:5000` via Vite.

### Demo credentials (after seeding)

| Role  | Email                        | Password  |
|-------|------------------------------|-----------|
| Admin | admin@ticketbooking.com      | admin123  |
| User  | user@ticketbooking.com       | user123   |

---

## API Documentation

### Auth

| Method | Endpoint              | Auth | Description             |
|--------|-----------------------|------|-------------------------|
| POST   | /api/auth/register    | ❌   | Register a new user     |
| POST   | /api/auth/login       | ❌   | Login and receive JWT   |

### Events

| Method | Endpoint                     | Auth  | Role  | Description             |
|--------|------------------------------|-------|-------|-------------------------|
| GET    | /api/events                  | ✅    | Any   | List upcoming events    |
| GET    | /api/events/search           | ✅    | Any   | Search/filter events    |
| POST   | /api/events                  | ✅    | Admin | Create event            |
| PUT    | /api/events/:id              | ✅    | Admin | Update event            |
| DELETE | /api/events/:id              | ✅    | Admin | Delete event            |
| POST   | /api/events/:id/add-seats    | ✅    | Admin | Add seats to event      |
| POST   | /api/events/:id/book         | ✅    | Any   | Book tickets            |

### Bookings

| Method | Endpoint                   | Auth | Description                      |
|--------|----------------------------|------|----------------------------------|
| GET    | /api/bookings/me           | ✅   | Get my bookings                  |
| POST   | /api/bookings/:id/cancel   | ✅   | Cancel my booking                |

---

## Business Rules

1. **Unique event code** — No two events may share an `eventCode`. Adding or updating with a duplicate code returns a 400 error.
2. **Ticket count** — Must be a whole number ≥ 1 and ≤ seats available. Invalid requests are rejected and seat count does not change.
3. **No past events** — Attempting to book a past event returns a 400 error.
4. **Booking record** — Every booking stores user, event, ticket count, total price (locked at booking time), booking timestamp, and status.
5. **Cancellation** — Only the booking owner may cancel, only before the event starts. Cancellation restores seats. Double-cancellation is rejected.

---

## Test Report

Run with:
```bash
cd backend && npx jest --runInBand --forceExit --coverage
```

**Results: 31 tests, 3 test suites, 0 failures**

| Suite             | Tests | Status |
|-------------------|-------|--------|
| auth.test.ts      | 7     | ✅ PASS |
| event.test.ts     | 15    | ✅ PASS |
| booking.test.ts   | 9     | ✅ PASS |

Coverage includes:
- Auth: registration (happy path, duplicate email, missing fields), login (happy path, wrong password, non-existent user)
- Events: admin CRUD, role-based access, duplicate event code, invalid category, search/filter by category/name/price
- Bookings: seat decrement, ticket validation (count, fractional, over-capacity), past event rejection, seat count unchanged on failure, totalPrice calculation, booking ownership, double-cancel prevention, seat restoration on cancel

---

## My AI Usage

### Tools Used

- **Kiro (Anthropic Claude)** — AI-assisted development via the Kiro IDE

### How I Used AI

- **Architecture design**: Used Kiro to brainstorm the layered architecture (routes → controllers → services → Prisma), deciding on the service layer as the primary location for business logic to keep controllers thin and testable.
- **TDD scaffolding**: Wrote test descriptions first, then asked Kiro to help generate test boilerplate for the supertest integration tests. I reviewed and adjusted each assertion to match the exact business rules in the spec.
- **Business rule implementation**: Implemented booking and cancellation rules (atomic transactions, seat restoration, double-cancel prevention) collaboratively — I described the rules in natural language and Kiro produced the Prisma transaction code, which I verified against the spec.
- **TypeScript types**: Used Kiro to generate the shared `types/index.ts` interfaces, ensuring consistency across frontend and backend.
- **React components**: Generated initial component structure with Kiro, then refined UI polish (Tailwind classes, accessibility, disabled states for sold-out/past events).
- **Error handling**: Kiro suggested the `getApiError` utility pattern to safely extract backend error messages from Axios responses.
- **Debugging**: When the event tests initially failed due to `beforeEach` DB cleanup running between `describe` blocks, used Kiro to diagnose the test isolation issue and restructure each `describe` block to manage its own setup.

### Reflection

Using an AI assistant significantly accelerated the boilerplate-heavy parts of the project (Prisma schema, Express middleware, React context setup). The most valuable use was as a pair programmer for the TDD cycle — I would describe what a test *should* assert, and Kiro would help draft it, letting me focus on whether the assertions correctly captured the business rule rather than on Jest syntax.

The critical skill remained in my hands: understanding *which* tests to write, *what* the business rules actually mean, and catching cases where generated code didn't match the spec (e.g. the initial test structure that lacked per-describe isolation). AI made me faster but did not replace the need to understand what I was building.

Every commit where AI was used carries the `Co-authored-by: Kiro <kiro@users.noreply.github.com>` trailer as required.
