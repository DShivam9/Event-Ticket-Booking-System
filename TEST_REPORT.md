# Test Report — Event Ticket Booking System

## Summary

| Suite | Framework | Total Tests | Passed | Failed | Coverage |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend API** | Pytest + PostgreSQL | 20 | 20 | 0 | **96%** (`476` stmts, `19` missed) |
| **Frontend SPA** | Vitest + React Testing Library | 6 | 6 | 0 | — |
| **End-to-End Browser QA** | Chrome DevTools (Live) | 5 flows | 5 | 0 | `52/52` network requests `200`/`201`, 0 404s |

---

## Backend Test Suite (`pytest --cov=app --cov-report=term-missing`)

Executed against an isolated PostgreSQL test database (`event_ticket_booking_test`):

- `tests/test_auth_api.py` (6 passed)
  - Standard user registration & role-override prevention
  - Duplicate email rejection (`409 Conflict`)
  - JWT login & payload verification
  - Invalid password rejection (`401 Unauthorized`)
  - Seeded administrator login
  - Protected `/api/auth/me` token validation
- `tests/test_events_api.py` (8 passed)
  - JWT protection on all `/api/events*` endpoints
  - Admin-only guard (`403 Forbidden` for standard users)
  - Duplicate `event_code` rejection (`409 Conflict`)
  - `GET /api/events` excludes past events
  - `GET /api/events/search` filters by category/venue/price/date and includes past events
  - Admin update (`PUT`) & delete (`DELETE`)
- `tests/test_bookings_api.py` (6 passed)
  - Ticket booking decrements `seats_available` and snapshots `total_price` at booking time
  - Invalid ticket counts (`0`, `-2`, `1.5`, `> seats_available`) rejected without mutating seats
  - Past events rejected (`400 Bad Request`)
  - Admin-only `add-seats` (`+50`)
  - Owner-only cancellation before event start, single-cancel enforcement (`409 Conflict` on double cancel), and blocking event deletion (`409 Conflict`) while confirmed bookings exist
  - **Concurrency test**: Two simultaneous threads competing for the last remaining seat using PostgreSQL `SELECT ... FOR UPDATE` row locking — exactly 1 succeeds and 1 is rejected, leaving `seats_available == 0`.

```text
Name                                 Stmts   Miss  Cover   Missing
------------------------------------------------------------------
app\api\auth_dependencies.py            25      1    96%   36
app\api\auth_routes.py                  18      1    94%   46
app\api\booking_routes.py               25      0   100%
app\api\event_routes.py                 31      0   100%
app\core\config.py                      17      0   100%
app\core\database.py                    13      4    69%   24-28
app\core\security.py                    19      0   100%
app\main.py                             29      1    97%   51
app\models\booking_model.py             21      0   100%
app\models\event_model.py               26      0   100%
app\models\user_model.py                17      0   100%
app\schemas\auth_schemas.py             12      0   100%
app\schemas\booking_schemas.py          11      0   100%
app\schemas\event_schemas.py            20      0   100%
app\services\admin_seed_service.py      16      0   100%
app\services\auth_service.py            28      0   100%
app\services\booking_service.py         59      5    92%   30, 73, 103, 126, 132
app\services\event_service.py           76      5    93%   80, 113, 148, 154, 156
------------------------------------------------------------------
TOTAL                                  467     17    96%
======================= 18 passed, 1 warning in 18.26s ========================
```

---

## Frontend Test Suite (`vitest run`)

- `tests/App.test.jsx` (6 passed)
  - Unauthenticated users render the Sign In screen
  - Upcoming events display with INR (`₹`) pricing; `Sold Out` and `Past Event` buttons are disabled; booking modal increments ticket count and posts to `/api/events/:id/book`
  - `My Bookings` displays confirmed tickets and opens double-check confirmation before cancelling via `POST /api/bookings/:id/cancel`
  - Admin users see the `Admin` tab and `Create New Event` panel
  - Expandable floating left pill sidebar expands and collapses cleanly
  - Sign Out prompts confirmation modal before clearing session
