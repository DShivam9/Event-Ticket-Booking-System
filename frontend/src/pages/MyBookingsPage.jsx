import { useCallback, useEffect, useState } from "react";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { cancelUserBooking, fetchMyBookings } from "../api/apiClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  formatEventDateTime,
  formatIndianRupees,
  isEventInPast,
} from "../utils/formatters.js";

export function MyBookingsPage({ onActionMessage }) {
  const { accessToken } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await fetchMyBookings(accessToken);
      setBookings(data);
    } catch (error) {
      setErrorMessage(error.message || "Failed to load your bookings.");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    setErrorMessage("");
    try {
      const updated = await cancelUserBooking(bookingId, accessToken);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item))
      );
      if (onActionMessage) {
        onActionMessage("Booking cancelled and seats returned to event.");
      }
    } catch (error) {
      setErrorMessage(error.message || "Unable to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <header className="liquid-glass-surface rounded-3xl p-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Review your confirmed tickets or cancel before an event starts.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-zinc-200 tabular-nums">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
        </span>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-400/30 bg-rose-950/40 p-4 text-xs text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="liquid-glass-surface h-40 rounded-3xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="liquid-glass-surface rounded-3xl p-12 text-center">
          <Ticket
            className="mx-auto h-8 w-8 text-zinc-500 mb-3"
            strokeWidth={1.75}
          />
          <p className="text-sm font-semibold text-white">No bookings yet</p>
          <p className="text-xs text-zinc-400 mt-1">
            Open the Events tab to reserve your first ticket.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 items-stretch">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === "confirmed";
            const eventStarted = isEventInPast(booking.event.date_time);
            const canCancel = isConfirmed && !eventStarted;

            return (
              <article
                key={booking.id}
                className="liquid-glass-surface rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-white">
                      {booking.event.name}
                    </h2>
                    <span
                      className={
                        isConfirmed
                          ? "rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-[#f5f2eb]"
                          : "rounded-full border border-zinc-600/40 bg-zinc-800/60 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400"
                      }
                    >
                      {isConfirmed ? "Confirmed" : "Cancelled"}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-zinc-400">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{booking.event.venue}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{formatEventDateTime(booking.event.date_time)}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <p className="text-xs text-zinc-300 tabular-nums">
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"} · Total:{" "}
                    <span className="font-semibold text-white">
                      {formatIndianRupees(booking.total_price)}
                    </span>
                  </p>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancelBooking(booking.id)}
                      className="cta-danger rounded-2xl min-h-[40px] px-4 py-2 text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/50"
                    >
                      {cancellingId === booking.id
                        ? "Cancelling..."
                        : "Cancel Booking"}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
