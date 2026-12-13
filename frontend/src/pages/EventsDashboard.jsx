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

function buildNormalizedSearchFilters(rawFilters) {
  return {
    ...rawFilters,
    min_date: rawFilters.min_date
      ? new Date(rawFilters.min_date).toISOString()
      : "",
    max_date: rawFilters.max_date
      ? new Date(`${rawFilters.max_date}T23:59:59`).toISOString()
      : "",
  };
}

export function EventsDashboard({ currentUser, onBookingSuccess }) {
  const { accessToken } = useAuth();
  const [eventsList, setEventsList] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedEventForBooking, setSelectedEventForBooking] = useState(null);

  const firstName =
    currentUser && currentUser.full_name
      ? currentUser.full_name.split(" ")[0]
      : "";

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
      const normalizedFilters = buildNormalizedSearchFilters(filters);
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
      const refreshed = await searchEventsByFilters(
        buildNormalizedSearchFilters(filters),
        accessToken
      );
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
      <header className="liquid-glass-surface rounded-3xl p-6 sm:p-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300/80 mb-1">
            {firstName ? `Welcome back, ${firstName}` : "Explore Live Experiences"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {isSearchActive ? "Matching Events" : "Upcoming Events"}
          </h1>
          <p className="text-xs text-zinc-200/80 mt-1.5">
            Filter by venue, category, or INR (₹) budget — then pick your seats
            in one step.
          </p>
        </div>
        <span className="self-start sm:self-end rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white tabular-nums">
          {eventsList.length} {eventsList.length === 1 ? "event" : "events"}
        </span>
      </header>

      <form
        onSubmit={handleSearchSubmit}
        className="liquid-glass-surface rounded-3xl p-6 space-y-5"
        aria-label="Search and filter events"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label
              htmlFor="filter-event-name"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              Event Name
            </label>
            <input
              id="filter-event-name"
              type="text"
              value={filters.name}
              onChange={(e) => handleFilterChange("name", e.target.value)}
              placeholder="e.g. Arijit Singh"
              className="glass-input w-full rounded-xl px-3.5 py-2 min-h-[40px] text-xs"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="filter-venue"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue}
              onChange={(e) => handleFilterChange("venue", e.target.value)}
              placeholder="e.g. Mumbai"
              className="glass-input w-full rounded-xl px-3.5 py-2 min-h-[40px] text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-category"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => handleFilterChange("category", e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2 min-h-[40px] text-xs bg-zinc-950/85"
            >
              {EVENT_CATEGORIES.map((option) => (
                <option key={option.value || "all"} value={option.value} className="bg-zinc-950 text-white">
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-min-price"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              value={filters.min_price}
              onChange={(e) => handleFilterChange("min_price", e.target.value)}
              placeholder="0"
              className="glass-input w-full rounded-xl px-3.5 py-2 min-h-[40px] text-xs tabular-nums"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-max-price"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              value={filters.max_price}
              onChange={(e) => handleFilterChange("max_price", e.target.value)}
              placeholder="10000"
              className="glass-input w-full rounded-xl px-3.5 py-2 min-h-[40px] text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 items-end pt-2 border-t border-white/15">
          <div className="lg:col-span-3">
            <label
              htmlFor="filter-from-date"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              From Date
            </label>
            <input
              id="filter-from-date"
              type="date"
              value={filters.min_date}
              onChange={(e) => handleFilterChange("min_date", e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 min-h-[40px] text-xs"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="filter-to-date"
              className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-300 mb-1.5"
            >
              To Date
            </label>
            <input
              id="filter-to-date"
              type="date"
              value={filters.max_date}
              onChange={(e) => handleFilterChange("max_date", e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 min-h-[40px] text-xs"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              className="cta-secondary inline-flex items-center gap-1.5 rounded-2xl min-h-[40px] px-4 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              className="cta-primary inline-flex items-center gap-1.5 rounded-2xl min-h-[40px] px-5 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Search Events</span>
            </button>
          </div>
        </div>
      </form>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300/30 bg-rose-950/45 p-4 text-xs text-rose-100"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="liquid-glass-surface h-72 rounded-3xl animate-pulse"
            />
          ))}
        </div>
      ) : eventsList.length === 0 ? (
        <div className="liquid-glass-surface rounded-3xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-white">No events match</p>
          <p className="text-xs text-zinc-300 max-w-sm mx-auto">
            Try widening your price or date filters, or view all upcoming events.
          </p>
          {isSearchActive ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="cta-secondary inline-flex items-center gap-1.5 rounded-2xl min-h-[40px] px-4 py-2 text-xs font-medium mt-2"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Clear Filters</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 items-stretch">
          {eventsList.map((eventItem, index) => (
            <EventCard
              key={eventItem.id}
              eventItem={eventItem}
              index={index}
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
