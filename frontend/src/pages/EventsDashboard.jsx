import { useCallback, useEffect, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import {
  bookEventTickets,
  fetchUpcomingEvents,
  searchEventsByFilters,
} from "../api/apiClient.js";
import { BookingModal } from "../components/BookingModal.jsx";
import { EventCard } from "../components/EventCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY_FILTERS = {
  name: "",
  venue: "",
  category: "",
  min_date: "",
  max_date: "",
  min_price: "",
  max_price: "",
};

const EVENT_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "concert", label: "Concert" },
  { value: "conference", label: "Conference" },
  { value: "sports", label: "Sports" },
  { value: "theatre", label: "Theatre" },
  { value: "other", label: "Other" },
];

export function EventsDashboard({ onBookingSuccess }) {
  const { accessToken } = useAuth();
  const [eventsList, setEventsList] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedEventForBooking, setSelectedEventForBooking] = useState(null);

  const loadUpcoming = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await fetchUpcomingEvents(accessToken);
      setEventsList(data);
      setIsSearchActive(false);
    } catch (error) {
      setErrorMessage(error.message || "Failed to load events.");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  const handleFilterChange = (fieldName, value) => {
    setFilters((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handleSearchSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const normalizedFilters = {
        ...filters,
        min_date: filters.min_date
          ? new Date(filters.min_date).toISOString()
          : "",
        max_date: filters.max_date
          ? new Date(`${filters.max_date}T23:59:59`).toISOString()
          : "",
      };
      const results = await searchEventsByFilters(
        normalizedFilters,
        accessToken
      );
      setEventsList(results);
      setIsSearchActive(true);
    } catch (error) {
      setErrorMessage(error.message || "Search failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    loadUpcoming();
  };

  const handleConfirmBooking = async (eventId, tickets) => {
    await bookEventTickets(eventId, tickets, accessToken);
    if (isSearchActive) {
      const refreshed = await searchEventsByFilters(filters, accessToken);
      setEventsList(refreshed);
    } else {
      await loadUpcoming();
    }
    if (onBookingSuccess) {
      onBookingSuccess(tickets);
    }
  };

  return (
    <section className="space-y-6">
      <div className="liquid-glass-surface rounded-2xl p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            {isSearchActive ? "Search Results" : "Upcoming Events"}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            1. Browse or filter events below · 2. Click Book Tickets to choose
            seats · 3. Track or cancel anytime in My Bookings
          </p>
        </div>
        <span className="self-start sm:self-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
          {eventsList.length} {eventsList.length === 1 ? "event" : "events"}
        </span>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="liquid-glass-surface rounded-2xl p-5 space-y-4"
        aria-label="Search and filter events"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={filters.name}
            onChange={(e) => handleFilterChange("name", e.target.value)}
            placeholder="Search event name..."
            aria-label="Event name"
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <input
            type="text"
            value={filters.venue}
            onChange={(e) => handleFilterChange("venue", e.target.value)}
            placeholder="Filter by venue..."
            aria-label="Venue"
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <select
            value={filters.category}
            onChange={(e) => handleFilterChange("category", e.target.value)}
            aria-label="Category"
            className="rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
          >
            {EVENT_CATEGORIES.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={filters.min_price}
              onChange={(e) => handleFilterChange("min_price", e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum price"
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              value={filters.max_price}
              onChange={(e) => handleFilterChange("max_price", e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum price"
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <label className="flex items-center gap-1.5">
              <span>From</span>
              <input
                type="date"
                value={filters.min_date}
                onChange={(e) => handleFilterChange("min_date", e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>To</span>
              <input
                type="date"
                value={filters.max_date}
                onChange={(e) => handleFilterChange("max_date", e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search Events</span>
            </button>
          </div>
        </div>
      </form>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="liquid-glass-surface h-64 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : eventsList.length === 0 ? (
        <div className="liquid-glass-surface rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-white">No events found</p>
          <p className="text-xs text-zinc-400 mt-1">
            Try clearing your filters or check back later for new listings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {eventsList.map((eventItem) => (
            <EventCard
              key={eventItem.id}
              eventItem={eventItem}
              onBookClick={setSelectedEventForBooking}
            />
          ))}
        </div>
      )}

      {selectedEventForBooking ? (
        <BookingModal
          eventItem={selectedEventForBooking}
          onClose={() => setSelectedEventForBooking(null)}
          onConfirmBooking={handleConfirmBooking}
        />
      ) : null}
    </section>
  );
}
