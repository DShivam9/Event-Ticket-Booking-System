import { useState } from "react";
import { createPortal } from "react-dom";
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

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="modal-enter w-full max-w-md liquid-glass-modal rounded-[28px] p-6">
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
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-[background-color,color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/35 p-4 mb-5 space-y-1.5 text-xs text-zinc-300">
          <p>
            <span className="text-zinc-400">Venue:</span> {eventItem.venue}
          </p>
          <p>
            <span className="text-zinc-400">Date:</span>{" "}
            {formatEventDateTime(eventItem.date_time)}
          </p>
          <p className="tabular-nums">
            <span className="text-zinc-400">Seats remaining:</span> {maxSeats}
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-400/30 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-2">
              How many tickets?
            </label>
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/40 p-2">
              <button
                type="button"
                onClick={decreaseCount}
                disabled={ticketCount <= 1}
                aria-label="Decrease ticket count"
                className="cta-secondary inline-flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-40"
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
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
                className="cta-secondary inline-flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-40"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-zinc-400">Total Amount</p>
              <p className="text-xl font-semibold text-[#f5f2eb] tabular-nums">
                {formatIndianRupees(totalBookingPrice)}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="cta-primary rounded-2xl min-h-[44px] px-5 py-2.5 text-sm font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
            >
              {isSubmitting ? "Booking..." : "Confirm Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
