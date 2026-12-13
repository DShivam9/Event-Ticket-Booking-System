import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatEventDateTime, formatIndianRupees } from "../utils/formatters.js";

export function BookingModal({ eventItem, onClose, onConfirmBooking }) {
  const [ticketCount, setTicketCount] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxSeats = eventItem.seats_available;
  const totalBookingPrice = Number(eventItem.ticket_price) * ticketCount;

  const decreaseCount = () => {
    setTicketCount((prev) => Math.max(1, prev - 1));
  };

  const increaseCount = () => {
    setTicketCount((prev) => Math.min(maxSeats, prev + 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await onConfirmBooking(eventItem.id, ticketCount);
      onClose();
    } catch (error) {
      setErrorMessage(error.message || "Unable to complete booking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md liquid-glass-surface rounded-3xl p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2
              id="booking-modal-title"
              className="text-lg font-semibold text-white"
            >
              Reserve Tickets
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">{eventItem.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-4 mb-5 space-y-1 text-xs text-zinc-300">
          <p>
            <span className="text-zinc-400">Venue:</span> {eventItem.venue}
          </p>
          <p>
            <span className="text-zinc-400">Date:</span>{" "}
            {formatEventDateTime(eventItem.date_time)}
          </p>
          <p>
            <span className="text-zinc-400">Seats remaining:</span>{" "}
            {maxSeats}
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-2">
              How many tickets?
            </label>
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5">
              <button
                type="button"
                onClick={decreaseCount}
                disabled={ticketCount <= 1}
                aria-label="Decrease ticket count"
                className="rounded-lg border border-white/10 bg-white/5 p-2 text-white hover:bg-white/15 disabled:opacity-40 transition"
              >
                <Minus className="h-4 w-4" />
              </button>

              <span
                data-testid="ticket-count-value"
                className="text-lg font-semibold text-white tabular-nums"
              >
                {ticketCount}
              </span>

              <button
                type="button"
                onClick={increaseCount}
                disabled={ticketCount >= maxSeats}
                aria-label="Increase ticket count"
                className="rounded-lg border border-white/10 bg-white/5 p-2 text-white hover:bg-white/15 disabled:opacity-40 transition"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-zinc-400">Total Amount</p>
              <p className="text-xl font-semibold text-emerald-300">
                {formatIndianRupees(totalBookingPrice)}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60 transition"
            >
              {isSubmitting ? "Booking..." : "Confirm Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
