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
      <div className="liquid-glass-surface rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Review your confirmed tickets or cancel before an event starts.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
        </span>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="liquid-glass-surface h-32 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="liquid-glass-surface rounded-2xl p-10 text-center">
          <Ticket className="mx-auto h-8 w-8 text-zinc-500 mb-3" />
          <p className="text-sm font-medium text-white">No bookings yet</p>
          <p className="text-xs text-zinc-400 mt-1">
            Head to the Events tab to reserve your first ticket.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === "confirmed";
            const eventStarted = isEventInPast(booking.event.date_time);
            const canCancel = isConfirmed && !eventStarted;

            return (
              <article
                key={booking.id}
                className="liquid-glass-surface rounded-2xl p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold text-white">
                      {booking.event.name}
                    </h2>
                    <span
                      className={
                        isConfirmed
                          ? "rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                          : "rounded-full border border-zinc-500/30 bg-zinc-500/15 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
                      }
                    >
                      {isConfirmed ? "Confirmed" : "Cancelled"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatEventDateTime(booking.event.date_time)}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-300">
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"} · Total:{" "}
                    <span className="font-semibold text-white">
                      {formatIndianRupees(booking.total_price)}
                    </span>
                  </p>
                </div>

                {canCancel ? (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancelBooking(booking.id)}
                    className="self-start sm:self-center rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 transition"
                  >
                    {cancellingId === booking.id
                      ? "Cancelling..."
                      : "Cancel Booking"}
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
