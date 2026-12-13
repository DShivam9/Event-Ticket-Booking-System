import { Calendar, MapPin, Users } from "lucide-react";
import {
  formatEventDateTime,
  formatIndianRupees,
  isEventInPast,
} from "../utils/formatters.js";

export function EventCard({ eventItem, onBookClick }) {
  const isPast = isEventInPast(eventItem.date_time);
  const isSoldOut = eventItem.seats_available <= 0;
  const isBookDisabled = isPast || isSoldOut;

  let statusLabel = "Available";
  let statusClass = "border-white/15 bg-white/[0.06] text-zinc-200";

  if (isPast) {
    statusLabel = "Past Event";
    statusClass = "border-zinc-600/40 bg-zinc-800/60 text-zinc-400";
  } else if (isSoldOut) {
    statusLabel = "Sold Out";
    statusClass = "border-rose-400/25 bg-rose-950/40 text-rose-200";
  } else if (eventItem.seats_available <= 10) {
    statusLabel = `Only ${eventItem.seats_available} left`;
    statusClass = "border-amber-300/25 bg-amber-950/40 text-amber-200";
  }

  let buttonText = "Book Tickets";
  if (isPast) {
    buttonText = "Event Ended";
  } else if (isSoldOut) {
    buttonText = "Sold Out";
  }

  return (
    <article className="liquid-glass-surface rounded-3xl p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-zinc-300">
            {eventItem.category}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${statusClass}`}
          >
            {statusLabel}
          </span>
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-white">
          {eventItem.name}
        </h3>
        <p className="text-xs font-mono text-zinc-400 mt-1">
          {eventItem.event_code}
        </p>

        <dl className="mt-5 space-y-2.5 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <dd className="truncate">{eventItem.venue}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <dd>{formatEventDateTime(eventItem.date_time)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <dd className="tabular-nums">
              {eventItem.seats_available} seats available
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">
            Ticket Price
          </p>
          <p className="text-base font-semibold text-white tabular-nums">
            {formatIndianRupees(eventItem.ticket_price)}
          </p>
        </div>

        <button
          type="button"
          disabled={isBookDisabled}
          onClick={() => onBookClick(eventItem)}
          className={
            isBookDisabled
              ? "rounded-2xl min-h-[40px] px-4 py-2 text-xs font-medium bg-white/[0.05] text-zinc-500 border border-white/5 cursor-not-allowed"
              : "cta-primary rounded-2xl min-h-[40px] px-4 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
          }
        >
          {buttonText}
        </button>
      </div>
    </article>
  );
}
