# Event Ticket Booking System — Master Project Plan & Architecture

> **Status:** Approved Blueprint (No application code written yet)  
> **Target Repository:** `https://github.com/DShivam9/Event-Ticket-Booking-System`  
> **Assessment Rules Source:** [Event Ticket Booking System Incubyte Assessment.pdf](./Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)

---

## 1. Assessment Compliance & Non-Negotiables

Every step of this project is designed to strictly satisfy the Incubyte TDD Kata requirements:

1. **Fresh Repository:** New Git repository initialized for this assessment with first commit dated after receiving the prompt.
2. **Strict TDD (Red → Green → Refactor):**
   - Failing tests are written **before** implementation code.
   - Git history explicitly narrates the journey: `test: ...` (Red) → `feat: ...` (Green) → `refactor: ...` (Refactor).
3. **AI Transparency & Co-Authorship:**
   - Every AI-assisted commit ends with **two blank lines** followed by:
     ```text
     Co-authored-by: Antigravity (Gemini) <AI@users.noreply.github.com>
     ```
   - `README.md` includes a detailed **"My AI Usage"** section.
   - `prompts/` directory at the repository root contains **unmodified, unedited, unsummarized** raw chat exports (only local paths, personal info, or credentials redacted if needed).
4. **Code Readability & Quality Standards (Non-Negotiable):**
   - **Plain-English Naming:** All classes, functions, components, hooks, and variables use clear, descriptive English names so any reader immediately understands what the code does (e.g., `EventBookingService`, `calculateTotalBookingPrice`, `UpcomingEventsDashboard`, `TicketQuantitySelector`). No cryptic abbreviations.
   - **Clean Indentation & Formatting:** Consistent indentation (4 spaces for Python, 2 spaces for TypeScript/JSX/CSS), shallow nesting, and early returns.
   - **SOLID & Single Responsibility:** Each module, service, and React component has one clear responsibility.
   - **Meaningful Comments & Docstrings:** Concise docstrings on public classes/functions; inline comments explain *why* for non-obvious logic (e.g., row locking), never *what*.

---

## 2. Locked Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend** | Python 3.11+ + FastAPI | RESTful API, validation (Pydantic), dependency injection |
| **ORM & Migrations** | SQLAlchemy 2.x + Alembic | Models, PostgreSQL transactions, row-level locking |
| **Database** | PostgreSQL (via Docker Compose) | Persistent relational storage (no in-memory DB) |
| **Backend Testing** | Pytest + HTTPX + pytest-cov | Unit, integration, and concurrency tests + coverage report |
| **Frontend** | React + Vite + Tailwind CSS | Minimal, dark-themed, responsive Single-Page Application |
| **3D / Liquid Glass** | Three.js / WebGL | Real refractive/transmissive liquid glass effect |
| **Frontend Testing** | Vitest + React Testing Library | Component, state, and API-integration tests |
| **Deployment** | Vercel | Production hosting |

---

## 3. Database Schema & Core Business Rules

### 3.1 Tables

1. **`users`**
   - `id` (UUID / Integer Primary Key)
   - `full_name` (String, required)
   - `email` (String, unique, indexed, required)
   - `password_hash` (String, bcrypt/argon2, required)
   - `role` (Enum: `'user' | 'admin'`, default `'user'`)
   - `created_at` (Timezone-aware UTC timestamp)

2. **`events`**
   - `id` (UUID / Integer Primary Key)
   - `event_code` (String, unique, indexed, required)
   - `name` (String, required)
   - `venue` (String, required)
   - `category` (Enum: `'concert' | 'conference' | 'sports' | 'theatre' | 'other'`, required)
   - `date_time` (Timezone-aware UTC timestamp, required)
   - `ticket_price` (`Numeric(10, 2)`, `>= 0`, displayed as **INR `₹`**)
   - `seats_available` (Integer, `>= 0`, required)
   - `created_at`, `updated_at` (Timezone-aware UTC timestamps)

3. **`bookings`**
   - `id` (UUID / Integer Primary Key)
   - `user_id` (Foreign Key → `users.id`, indexed)
   - `event_id` (Foreign Key → `events.id`, indexed)
   - `tickets` (Integer, `>= 1`, required)
   - `total_price` (`Numeric(10, 2)`, snapshot of `event.ticket_price * tickets` at booking time)
   - `booked_at` (Timezone-aware UTC timestamp)
   - `status` (Enum: `'confirmed' | 'cancelled'`, default `'confirmed'`)

### 3.2 Business & Security Rules

- **Admin Seeding:** `/api/auth/register` always creates a `'user'` account (any role field in request body is ignored/rejected). Admin account is seeded idempotently from `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) on startup/seed script.
- **Protected Routes:** All `/api/events*` and `/api/bookings*` endpoints require a valid JWT Bearer token (`401 Unauthorized` otherwise).
- **Unique Event Code:** Creating or updating an event with an `event_code` that already belongs to another event returns `409 Conflict` with a clear error message.
- **Upcoming vs Past Events:**
  - `GET /api/events` returns **only upcoming events** (`date_time > now`).
  - `GET /api/events/search` returns **matching events including past events**, so users can find them, while the API and UI strictly prevent booking past events.
- **Ticket Count Validation:** Booking `tickets` must be a whole integer `>= 1` and `<= seats_available`. Invalid values return `400`/`422` and never mutate `seats_available`.
- **Atomic Concurrency Control:** Booking (`POST /api/events/:id/book`) and Cancellation (`POST /api/bookings/:id/cancel`) execute inside a PostgreSQL transaction using `SELECT ... FOR UPDATE` row-level locking on the target `events` row so simultaneous requests for the last seat can never oversell or produce negative seats.
- **Cancellation Rules:** Only the booking owner can cancel (`403 Forbidden` for others), only before `event.date_time`, and never twice (`409 Conflict` if already cancelled). Cancelling marks `status = 'cancelled'` and atomically returns `tickets` to `seats_available`.
- **Safe Event Deletion:** `DELETE /api/events/:id` (Admin only) is blocked with `409 Conflict` if the event has any `confirmed` bookings, preserving user booking history.

---

## 4. Vercel React Best Practices (Applied to Frontend)

Our React + Vite + Tailwind + Three.js frontend will strictly follow Vercel's prioritized optimization rules:

1. **Bundle Size Optimization (CRITICAL):**
   - `bundle-barrel-imports`: Import icons, utilities, and components directly from their source files rather than barrel `index.ts` re-exports.
   - `bundle-dynamic-imports` & `bundle-conditional`: Lazy-load heavy modules—specifically the **Three.js Liquid Glass Canvas** and the **Admin Management Panel**—using `React.lazy()` + `Suspense` so initial authentication and dashboard rendering remain fast.
2. **Eliminating Waterfalls (CRITICAL):**
   - `async-parallel`: Fetch independent resources (e.g., upcoming events + user bookings) concurrently with `Promise.all()` rather than sequential `await` chains.
3. **Client-Side Data & Storage (MEDIUM-HIGH):**
   - `client-localstorage-schema`: Store minimal versioned auth state in `localStorage` with safe JSON parsing and clear invalidation on `401`.
   - `client-passive-event-listeners`: Use passive listeners for scroll/pointer tracking if used by WebGL parallax.
4. **Re-render Optimization (MEDIUM):**
   - `rerender-derived-state-no-effect`: Compute derived states (`isSoldOut`, `isPastEvent`, `canCancel`, filtered lists, total price preview) directly during render—never via `useEffect` + `setState`.
   - `rerender-functional-setstate`: Use functional state updates (`setState(prev => ...)`) for stable callbacks.
   - `rerender-no-inline-components`: Never declare child components inside another component's render function.
   - `rerender-memo`: Isolate expensive or frequently updating UI (such as the WebGL canvas or filter inputs) from static sections.
5. **Rendering & JS Performance (MEDIUM / LOW-MEDIUM):**
   - `rendering-conditional-render`: Always use explicit ternary expressions (`condition ? <Component /> : null`) instead of `&&` so falsy numbers like `0` never render accidentally.
   - `rendering-hoist-jsx`: Hoist static SVG/JSX elements outside component render functions.
   - `js-early-exit`: Use early returns in handlers, validators, and render guards.

---

## 5. Detailed Phase-by-Phase Execution Plan

### Phase 1: Repository, Docker & Project Scaffolding
**Goal:** Establish a clean, reproducible foundation linked to GitHub before writing any feature code.

1. Initialize Git in `d:\icu assign` and link remote `https://github.com/DShivam9/Event-Ticket-Booking-System`.
2. Create clean directory layout:
   ```text
   Event-Ticket-Booking-System/
   ├── backend/
   │   ├── app/
   │   │   ├── api/            # FastAPI route handlers (auth, events, bookings)
   │   │   ├── core/           # Config, security/JWT, database session
   │   │   ├── models/         # SQLAlchemy ORM models
   │   │   ├── schemas/        # Pydantic request/response schemas
   │   │   └── services/       # Business logic (SOLID, plain-English classes)
   │   ├── alembic/            # Database migrations
   │   ├── tests/              # Pytest unit, integration & concurrency tests
   │   ├── requirements.txt
   │   └── pyproject.toml
   ├── frontend/
   │   ├── src/
   │   │   ├── api/            # Clean typed API client functions
   │   │   ├── components/     # Reusable UI + Three.js LiquidGlassBackdrop
   │   │   ├── context/        # AuthContext (JWT + user role)
   │   │   ├── pages/          # Login, Register, EventsDashboard, MyBookings, AdminPanel
   │   │   └── utils/          # Currency formatting (INR), date helpers
   │   ├── tests/              # Vitest + React Testing Library tests
   │   ├── package.json
   │   └── vite.config.js
   ├── prompts/                # Raw unmodified AI chat exports
   ├── screenshots/            # Final UI screenshots for README
   ├── docker-compose.yml      # PostgreSQL service + healthcheck
   ├── .env.example            # Safe template env vars
   └── README.md
   ```
3. Verify Docker PostgreSQL starts cleanly (`docker compose up -d`).
4. Make initial scaffold commit with `Co-authored-by` trailer.

---

### Phase 2: Backend API via Strict TDD (Red → Green → Refactor)
**Goal:** Build a rock-solid, well-tested FastAPI backend where every rule is proven by tests first.

1. **Database & Admin Seed:**
   - Configure SQLAlchemy engine/session, Alembic initial migration, and idempotent `seed_admin_user()` helper.
2. **Authentication (`auth_routes.py`, `auth_service.py`):**
   - *Red:* Tests for register success, duplicate email `409`, ignoring client-sent `role: "admin"`, login success + JWT payload, wrong password `401`, missing/invalid token `401`.
   - *Green:* Implement bcrypt/argon2 password hashing, JWT creation/verification, `get_current_user`, and `require_admin_user`.
   - *Refactor:* Clean separation between route, schema, and `AuthService`.
3. **Events (`event_routes.py`, `event_service.py`):**
   - *Red:* Tests for Admin create/update/delete, non-Admin `403`, duplicate `event_code` `409`, `GET /api/events` excluding past events, `GET /api/events/search` filtering by `name`, `venue`, `category`, `min_date`/`max_date`, `min_price`/`max_price` (and including past events), `DELETE` blocked `409` when confirmed bookings exist.
   - *Green:* Implement `EventService` and endpoints.
   - *Refactor:* Extract clean query-filter builder helper.
4. **Bookings & Seat Management (`booking_routes.py`, `booking_service.py`):**
   - *Red:* Tests for booking valid tickets (seats decrement, `total_price` snapshot saved), rejecting `0`, negative, non-integer, `> seats_available`, past events, `add-seats` (Admin only, positive integer), `GET /api/bookings/me` (only own bookings), `POST /api/bookings/:id/cancel` (owner only, before event start, cannot cancel twice, seats restored).
   - *Red (Concurrency):* Test two concurrent booking requests competing for the last remaining seat → verify exactly 1 succeeds (`201`) and 1 fails (`409`/`400`), leaving `seats_available == 0`.
   - *Green:* Implement `BookingService` with `with_for_update()` row locking inside DB transaction.
   - *Refactor:* Ensure clean error classes and readable method names.
5. **Test Report:** Run `pytest --cov=app --cov-report=term-missing` and save clean test report output.

---

### Phase 3: Frontend SPA (Minimal Dark UI + Three.js Liquid Glass + First-Time UX)
**Goal:** Deliver an intuitive, minimal dark-themed interface with real WebGL liquid glass that guides first-time users effortlessly.

1. **Design & First-Time UX Clarity:**
   - **Color & Surface:** Deep obsidian dark background (`#09090b` / `#0b0f17`), crisp high-contrast text (`#f8fafc` primary, `#94a3b8` muted), subtle luminous borders, emerald/amber/rose status pills.
   - **Real Liquid Glass (Three.js / WebGL):**
     - `LiquidGlassBackdrop` component using Three.js `MeshPhysicalMaterial` (`transmission`, `thickness`, `ior`, `roughness`, `clearcoat`, subtle organic vertex/normal animation) rendered behind key surfaces/cards, with clean `ResizeObserver`, `requestAnimationFrame` cleanup, `prefers-reduced-motion` support, and graceful fallback when WebGL is unavailable (e.g. headless test environments).
   - **Guided User Flow:**
     - **Step 1 (Auth):** Clean Login / Register toggle with clear validation messages and demo/admin hint if helpful.
     - **Step 2 (Events Dashboard):** Top navigation (`Events`, `My Bookings`, `Admin` [only if admin], `Sign Out`), prominent Search & Filter bar (Name/Venue, Category pills, Date range, INR Price range), and event cards showing clear status badges (`Upcoming`, `Low Seats`, `Sold Out`, `Past Event`).
     - **Step 3 (Booking Flow):** Inline or modal `TicketQuantitySelector` with `- / +` controls, live `Total: ₹X,XXX.XX` calculation, and explicit disabled states with human-readable reasons (`"Sold Out"` or `"Event Ended"`).
     - **Step 4 (`My Bookings`):** Clear booking cards with Event Name, Venue, Date/Time, Ticket Count, Total Paid (`₹`), Status badge (`Confirmed` / `Cancelled`), and a `Cancel Booking` button only when cancellable.
     - **Step 5 (Admin Panel):** Clean tabbed/modal forms for Create Event, Edit Event, Add Seats (`+50`), and Delete Event (with clear warning if bookings exist).
2. **Frontend Automated Tests (Vitest + RTL):**
   - Test Auth redirects & login/register forms.
   - Test Events Dashboard rendering, search/filter queries, and disabled Book button on sold-out/past events.
   - Test Booking submission & `My Bookings` cancellation flow.
   - Test Admin-only UI visibility and event/seat forms.
3. **Live Browser Verification:**
   - Run FastAPI + PostgreSQL + Vite dev server locally, test every user & admin flow end-to-end in the browser, verify zero console/network errors, and capture screenshots for `README.md`.

---

### Phase 4: Documentation, Prompts, Deployment & Submission
1. **Screenshots:** Save clean UI screenshots in `screenshots/`.
2. **`README.md`:**
   - Clear project explanation & architecture overview.
   - Step-by-step local setup instructions (Docker Postgres, Backend, Frontend, running tests).
   - Embedded screenshots of the live app.
   - Mandatory **"My AI Usage"** section detailing tools used, how they were used, and workflow reflection.
3. **Test Report:** Include backend (`pytest`) and frontend (`vitest`) test results/reports.
4. **AI Chat History (`prompts/`):** Copy raw, unmodified session exports into `prompts/` (redacting only credentials/local paths if necessary).
5. **Vercel Deployment:** Configure `vercel.json` / environment variables and deploy live.
6. **Final Push:** Verify clean `git log` (Red → Green → Refactor + `Co-authored-by` trailers) and push all branches/commits to `https://github.com/DShivam9/Event-Ticket-Booking-System`.

---

## 6. How to Proceed
Review this plan. When ready, say **"start"** (or request any changes) to begin **Phase 1: Repository, Docker & Project Scaffolding**.
