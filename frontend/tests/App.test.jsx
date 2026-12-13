import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.jsx";

vi.mock("../src/components/LiquidGlassBackdrop.jsx", () => ({
  default: () => <div data-testid="liquid-glass-backdrop" />,
}));

function buildJsonResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
}

describe("Event Ticket Booking SPA", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders Sign In screen when unauthenticated", async () => {
    render(<App />);
    expect(await screen.findByText("Welcome to EventPass")).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBeInTheDocument();
  });

  it("shows upcoming events, disables sold-out/past Book buttons, and completes a booking", async () => {
    const futureIso = new Date(Date.now() + 86400000 * 5).toISOString();
    const pastIso = new Date(Date.now() - 86400000 * 2).toISOString();

    localStorage.setItem(
      "event_booking_auth_v1",
      JSON.stringify({
        accessToken: "fake-jwt",
        user: { id: 1, full_name: "Aarav", email: "a@b.com", role: "user" },
      })
    );

    const mockFetch = vi.fn((url, options = {}) => {
      if (url.endsWith("/api/events") && options.method === "GET") {
        return buildJsonResponse([
          {
            id: 10,
            event_code: "EVT-1",
            name: "Indie Concert",
            venue: "Mumbai",
            category: "concert",
            date_time: futureIso,
            ticket_price: "1500.00",
            seats_available: 5,
          },
          {
            id: 11,
            event_code: "EVT-2",
            name: "Sold Out Show",
            venue: "Delhi",
            category: "theatre",
            date_time: futureIso,
            ticket_price: "900.00",
            seats_available: 0,
          },
          {
            id: 12,
            event_code: "EVT-3",
            name: "Past Summit",
            venue: "Pune",
            category: "conference",
            date_time: pastIso,
            ticket_price: "1200.00",
            seats_available: 10,
          },
        ]);
      }

      if (url.endsWith("/api/events/10/book") && options.method === "POST") {
        return buildJsonResponse(
          {
            id: 50,
            user_id: 1,
            event_id: 10,
            tickets: 2,
            total_price: "3000.00",
            status: "confirmed",
          },
          201
        );
      }

      return buildJsonResponse([]);
    });

    global.fetch = mockFetch;
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Indie Concert")).toBeInTheDocument();
    });

    expect(screen.queryByRole("button", { name: /^admin$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sold Out" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Event Ended" })).toBeDisabled();

    const bookButton = screen.getByRole("button", { name: "Book Tickets" });
    await user.click(bookButton);

    expect(screen.getByText("Reserve Tickets")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /increase ticket count/i }));
    expect(screen.getByTestId("ticket-count-value")).toHaveTextContent("2");

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/10/book"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ tickets: 2 }),
        })
      );
    });
  });

  it("allows user to cancel an active booking in My Bookings", async () => {
    const futureIso = new Date(Date.now() + 86400000 * 3).toISOString();

    localStorage.setItem(
      "event_booking_auth_v1",
      JSON.stringify({
        accessToken: "fake-jwt",
        user: { id: 1, full_name: "Aarav", email: "a@b.com", role: "user" },
      })
    );

    const mockFetch = vi.fn((url, options = {}) => {
      if (url.endsWith("/api/events")) {
        return buildJsonResponse([]);
      }
      if (url.endsWith("/api/bookings/me")) {
        return buildJsonResponse([
          {
            id: 77,
            user_id: 1,
            event_id: 10,
            tickets: 2,
            total_price: "3000.00",
            booked_at: new Date().toISOString(),
            status: "confirmed",
            event: {
              id: 10,
              event_code: "EVT-1",
              name: "Indie Concert",
              venue: "Mumbai",
              category: "concert",
              date_time: futureIso,
              ticket_price: "1500.00",
              seats_available: 3,
            },
          },
        ]);
      }
      if (url.endsWith("/api/bookings/77/cancel") && options.method === "POST") {
        return buildJsonResponse({
          id: 77,
          user_id: 1,
          event_id: 10,
          tickets: 2,
          total_price: "3000.00",
          booked_at: new Date().toISOString(),
          status: "cancelled",
          event: {
            id: 10,
            event_code: "EVT-1",
            name: "Indie Concert",
            venue: "Mumbai",
            category: "concert",
            date_time: futureIso,
            ticket_price: "1500.00",
            seats_available: 5,
          },
        });
      }
      return buildJsonResponse([]);
    });

    global.fetch = mockFetch;
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole("button", { name: /my bookings/i })[0]);

    await waitFor(() => {
      expect(screen.getByText("Indie Concert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(screen.getByText("Cancel this booking?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(screen.getByText("Cancelled")).toBeInTheDocument();
    });
  });

  it("shows Admin tab and Create New Event form for admin users", async () => {
    localStorage.setItem(
      "event_booking_auth_v1",
      JSON.stringify({
        accessToken: "admin-jwt",
        user: { id: 1, full_name: "System Admin", email: "admin@eventbooking.com", role: "admin" },
      })
    );

    global.fetch = vi.fn(() => buildJsonResponse([]));
    const user = userEvent.setup();
    render(<App />);

    const adminButtons = await screen.findAllByRole("button", { name: /^admin$/i });
    await user.click(adminButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Create New Event")).toBeInTheDocument();
    });
  });

  it("expands and collapses the floating left pill sidebar", async () => {
    localStorage.setItem(
      "event_booking_auth_v1",
      JSON.stringify({
        accessToken: "fake-jwt",
        user: { id: 1, full_name: "Aarav", email: "a@b.com", role: "user" },
      })
    );

    global.fetch = vi.fn(() => buildJsonResponse([]));
    const user = userEvent.setup();
    render(<App />);

    const expandButton = await screen.findByRole("button", {
      name: /expand sidebar/i,
    });
    expect(expandButton).toHaveAttribute("aria-expanded", "false");

    await user.click(expandButton);

    const collapseButton = screen.getByRole("button", {
      name: /collapse sidebar/i,
    });
    expect(collapseButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Aarav")).toBeInTheDocument();
  });

  it("asks for confirmation before signing out", async () => {
    localStorage.setItem(
      "event_booking_auth_v1",
      JSON.stringify({
        accessToken: "fake-jwt",
        user: { id: 1, full_name: "Aarav", email: "a@b.com", role: "user" },
      })
    );

    global.fetch = vi.fn(() => buildJsonResponse([]));
    const user = userEvent.setup();
    render(<App />);

    const signOutButtons = await screen.findAllByRole("button", {
      name: /sign out/i,
    });
    await user.click(signOutButtons[0]);

    expect(screen.getByText("Sign out of EventPass?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /stay signed in/i }));
    expect(screen.queryByText("Sign out of EventPass?")).not.toBeInTheDocument();
  });
});
