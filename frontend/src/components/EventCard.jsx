import { Calendar, MapPin, Users } from "lucide-react";
import {
  formatEventDateTime,
  formatIndianRupees,
  isEventInPast,
} from "../utils/formatters.js";

export function EventCard({ eventItem, index = 0, onBookClick }) {
  const isPast = isEventInPast(eventItem.date_time);
  const isSoldOut = eventItem.seats_available <= 0;
  const isBookDisabled = isPast || isSoldOut;

  let statusLabel = "Available";
  let statusClass = "border-white/20 bg-white/10 text-white";

  if (isPast) {
    statusLabel = "Past Event";
    statusClass = "border-white/10 bg-black/25 text-zinc-400";
  } else if (isSoldOut) {
    statusLabel = "Sold Out";
    statusClass = "border-rose-300/25 bg-rose-500/15 text-rose-200";
  } else if (eventItem.seats_available <= 10) {
    statusLabel = `Only ${eventItem.seats_available} left`;
    statusClass = "border-amber-200/30 bg-amber-400/15 text-amber-100";
  }

  let buttonText = "Book Tickets";
  if (isPast) {
    buttonText = "Event Ended";
  } else if (isSoldOut) {
    buttonText = "Sold Out";
  }

  const animationDelayMs = Math.min(index * 45, 225);

  return (
    <article
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className="card-enter liquid-glass-surface rounded-3xl p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-100">
            {eventItem.category}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${statusClass}`}
          >
            {statusLabel}
          </span>
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-white leading-snug">
          {eventItem.name}
        </h3>
        <p className="text-[11px] font-mono tracking-wide text-zinc-300/75 mt-1">
          {eventItem.event_code}
        </p>

        <dl className="mt-5 space-y-2.5 text-xs text-zinc-200/90">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-zinc-300 shrink-0" strokeWidth={1.75} />
            <dd className="truncate">{eventItem.venue}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-zinc-300 shrink-0" strokeWidth={1.75} />
            <dd>{formatEventDateTime(eventItem.date_time)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-zinc-300 shrink-0" strokeWidth={1.75} />
            <dd className="tabular-nums">
              {eventItem.seats_available} seats available
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-300/80">
            Per Ticket
          </p>
          <p className="text-xl font-semibold tracking-tight text-white tabular-nums mt-0.5">
            {formatIndianRupees(eventItem.ticket_price)}
          </p>
        </div>

        <button
          type="button"
          disabled={isBookDisabled}
          onClick={() => onBookClick(eventItem)}
          className={
            isBookDisabled
              ? "rounded-2xl min-h-[42px] px-4 py-2 text-xs font-medium bg-white/[0.06] text-zinc-400 border border-white/10 cursor-not-allowed"
              : "cta-primary rounded-2xl min-h-[42px] px-4 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
          }
        >
          {buttonText}
        </button>
      </div>
    </article>
  );
}
