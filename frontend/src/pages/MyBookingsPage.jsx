import { useCallback, useEffect, useState } from "react";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { cancelUserBooking, fetchMyBookings } from "../api/apiClient.js";
import { ConfirmActionModal } from "../components/ConfirmActionModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  formatEventDateTime,
  formatIndianRupees,
  isEventInPast,
} from "../utils/formatters.js";

export function MyBookingsPage({ onNavigateToEvents, onActionMessage }) {
  const { accessToken } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [bookingPendingCancel, setBookingPendingCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const handleConfirmCancel = async () => {
    if (!bookingPendingCancel) {
      return;
    }
    setIsCancelling(true);
    setErrorMessage("");
    try {
      const updated = await cancelUserBooking(
        bookingPendingCancel.id,
        accessToken
      );
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingPendingCancel.id ? updated : item
        )
      );
      setBookingPendingCancel(null);
      if (onActionMessage) {
        onActionMessage("Booking cancelled and seats returned to event.");
      }
    } catch (error) {
      setErrorMessage(error.message || "Unable to cancel booking.");
      setBookingPendingCancel(null);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <section className="space-y-6">
      <header className="liquid-glass-surface rounded-3xl p-6 sm:p-7 flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300/80 mb-1">
            Reservation History
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="text-xs text-zinc-200/80 mt-1.5">
            Review confirmed tickets or release seats before an event begins.
          </p>
        </div>
        <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white tabular-nums">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
        </span>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300/30 bg-rose-950/45 p-4 text-xs text-rose-100"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="liquid-glass-surface h-44 rounded-3xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="liquid-glass-surface rounded-3xl p-12 text-center space-y-3">
          <Ticket
            className="mx-auto h-8 w-8 text-zinc-300"
            strokeWidth={1.75}
          />
          <p className="text-base font-semibold text-white">No bookings yet</p>
          <p className="text-xs text-zinc-300 max-w-sm mx-auto">
            Your reserved tickets will appear here once you book an upcoming
            event.
          </p>
          {onNavigateToEvents ? (
            <button
              type="button"
              onClick={onNavigateToEvents}
              className="cta-primary rounded-2xl min-h-[40px] px-4 py-2 text-xs font-semibold mt-2"
            >
              Browse Upcoming Events
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 items-stretch">
          {bookings.map((booking, index) => {
            const isConfirmed = booking.status === "confirmed";
            const eventStarted = isEventInPast(booking.event.date_time);
            const canCancel = isConfirmed && !eventStarted;
            const animationDelayMs = Math.min(index * 45, 225);

            return (
              <article
                key={booking.id}
                style={{ animationDelay: `${animationDelayMs}ms` }}
                className="card-enter liquid-glass-surface rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold tracking-tight text-white">
                      {booking.event.name}
                    </h2>
                    <span
                      className={
                        isConfirmed
                          ? "rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white"
                          : "rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400"
                      }
                    >
                      {isConfirmed ? "Confirmed" : "Cancelled"}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-zinc-200/90">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-300" strokeWidth={1.75} />
                      <span>{booking.event.venue}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-300" strokeWidth={1.75} />
                      <span>{formatEventDateTime(booking.event.date_time)}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-3">
                  <div className="tabular-nums">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-300/80">
                      {booking.tickets}{" "}
                      {booking.tickets === 1 ? "Ticket" : "Tickets"}
                    </p>
                    <p className="text-base font-semibold text-white mt-0.5">
                      {formatIndianRupees(booking.total_price)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => setBookingPendingCancel(booking)}
                      className="cta-danger rounded-2xl min-h-[40px] px-4 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/50"
                    >
                      Cancel Booking
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmActionModal
        isOpen={Boolean(bookingPendingCancel)}
        title="Cancel this booking?"
        description={
          bookingPendingCancel
            ? `Your ${bookingPendingCancel.tickets} ${
                bookingPendingCancel.tickets === 1 ? "ticket" : "tickets"
              } for "${bookingPendingCancel.event.name}" will be cancelled and seats returned.`
            : ""
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Tickets"
        tone="danger"
        isProcessing={isCancelling}
        onCancel={() => setBookingPendingCancel(null)}
        onConfirm={handleConfirmCancel}
      />
    </section>
  );
}
