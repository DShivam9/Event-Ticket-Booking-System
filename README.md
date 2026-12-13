# Event Ticket Booking System (EventPass)

A full-stack Event Ticket Booking System built with **Test-Driven Development (TDD)**, featuring a **FastAPI + PostgreSQL** REST API and a **React + Tailwind CSS + WebGL** Single-Page Application with refractive liquid glass visuals.

## Live Deployment

- **Frontend (Vercel)**: https://event-ticket-booking-system-fronten-eight.vercel.app/
- **Backend API (Render)**: https://event-ticket-booking-system-jmet.onrender.com/
- **API Docs (Swagger)**: https://event-ticket-booking-system-jmet.onrender.com/docs
- **GitHub Repository**: https://github.com/DShivam9/Event-Ticket-Booking-System

---

## Features

- **Authentication & Role-Based Access**:
  - User registration (`POST /api/auth/register`) and JWT login (`POST /api/auth/login`).
  - Public registration always assigns the standard `user` role; an administrator account is seeded idempotently from environment variables.
  - All `/api/events*` and `/api/bookings*` endpoints require a valid JWT Bearer token.
- **Events Management & Search**:
  - Admins can create, update, delete, and add seats to events (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`).
  - Unique `event_code` enforced across all events (`409 Conflict` on duplicates).
  - `GET /api/events` lists upcoming events; `GET /api/events/search` filters by name, venue, category (`concert`, `conference`, `sports`, `theatre`, `other`), date range, and INR (`₹`) price range (including past events marked unbookable).
  - Deleting an event with confirmed bookings is safely blocked (`409 Conflict`).
- **Atomic Bookings & Cancellations**:
  - `POST /api/events/:id/book` validates whole-number ticket counts (`>= 1`, `<= seats_available`), blocks past events, snapshots `total_price` at booking time, and uses PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) to prevent double-booking race conditions.
  - `GET /api/bookings/me` lists the logged-in user's bookings.
  - `POST /api/bookings/:id/cancel` allows only the booking owner to cancel before the event starts, atomically restoring seats and blocking duplicate cancellations.
- **Minimal Dark Liquid Glass Frontend**:
  - Built with React, Tailwind CSS, and a lazy-loaded Three.js `MeshPhysicalMaterial` refractive liquid glass backdrop.
  - Clear first-time user orientation, INR (`₹`) currency formatting, disabled states for sold-out/past events, and instant feedback banners.

---

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.x, PostgreSQL, PyJWT, bcrypt, Pytest
- **Frontend**: React 19, Vite, Tailwind CSS, WebGL Fragment Shader, Lucide Icons, Vitest + React Testing Library

---

## Local Setup & Running

### 1. Database (PostgreSQL)

Create two PostgreSQL databases locally (or use a cloud Postgres instance such as Neon/Supabase):
- `event_ticket_booking`
- `event_ticket_booking_test`

Copy `.env.example` to `.env` and update credentials if needed:
```bash
cp .env.example .env
```

Default seeded Admin credentials (from `.env.example`):
- **Email**: `admin@eventbooking.com`
- **Password**: `AdminPassword123!`

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Run backend tests & coverage:
```bash
pytest --cov=app --cov-report=term-missing
```

### 3. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Run frontend tests & production build:
```bash
npm test
npm run build
```

Open `http://localhost:5173` in your browser.

---

## Test Report

See [TEST_REPORT.md](./TEST_REPORT.md) for full test results (**21/21** backend tests at **96% coverage**, **6/6** frontend tests, and live browser QA verification).

---

## Screenshots

### Sign In (Three.js Liquid Glass Backdrop)
![Sign In Screen](./screenshots/signin.png)

### Events Dashboard & Search (INR Pricing)
![Events Dashboard](./screenshots/events-dashboard.png)

### My Bookings & Cancellation
![My Bookings](./screenshots/my-bookings.png)

### Admin Event Management
![Admin Panel](./screenshots/admin-panel.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Gemini)** — used inside the IDE as an engineering pair-programmer and browser QA assistant.

### How AI Was Used
1. **Requirements Analysis & Planning**: Scanned the assessment specification and produced [PROJECT_PLAN.md](./PROJECT_PLAN.md) after clarifying edge cases (past-event searchability, deletion blocking when bookings exist, INR pricing, and PostgreSQL row locking).
2. **TDD Red-Green-Refactor Workflow**: Wrote failing Pytest suites (`test_auth_api.py`, `test_events_api.py`, `test_bookings_api.py` including a multi-threaded last-seat concurrency test) before implementing the FastAPI services and routes, committing each phase sequentially with `Co-authored-by` trailers.
3. **Frontend Architecture & Three.js Liquid Glass**: Built the React + Tailwind SPA following Vercel React Best Practices (dynamic imports for `LiquidGlassBackdrop` and `AdminEventPanel`, derived render states, clean plain-English component names) and wrote Vitest + React Testing Library integration tests.
4. **Live Browser Verification**: Automated end-to-end QA in Chrome via DevTools to verify auth, admin event creation, search filtering, ticket booking, and cancellation, and captured the screenshots above.

### Reflection on Workflow Impact
Using AI in a strict Red-Green-Refactor loop sped up boilerplate, test-case brainstorming, and WebGL shader/material setup while keeping domain invariants (like `SELECT ... FOR UPDATE` row locking and snapshot pricing) verified by automated tests against real PostgreSQL. Full unmodified conversation transcripts are stored in [`prompts/`](./prompts/).
