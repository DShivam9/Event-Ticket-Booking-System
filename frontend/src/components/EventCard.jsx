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
  let statusClass =
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";

  if (isPast) {
    statusLabel = "Past Event";
    statusClass = "border-zinc-500/30 bg-zinc-500/15 text-zinc-300";
  } else if (isSoldOut) {
    statusLabel = "Sold Out";
    statusClass = "border-rose-500/30 bg-rose-500/10 text-rose-300";
  } else if (eventItem.seats_available <= 10) {
    statusLabel = `Only ${eventItem.seats_available} left`;
    statusClass = "border-amber-500/30 bg-amber-500/10 text-amber-300";
  }

  let buttonText = "Book Tickets";
  if (isPast) {
    buttonText = "Event Ended";
  } else if (isSoldOut) {
    buttonText = "Sold Out";
  }

  return (
    <article className="liquid-glass-surface rounded-2xl p-6 flex flex-col justify-between transition hover:border-white/25">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-zinc-300">
            {eventItem.category}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusClass}`}
          >
            {statusLabel}
          </span>
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-white">
          {eventItem.name}
        </h3>
        <p className="text-xs font-mono text-zinc-400 mt-0.5">
          {eventItem.event_code}
        </p>

        <dl className="mt-4 space-y-2 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <dd className="truncate">{eventItem.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <dd>{formatEventDateTime(eventItem.date_time)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <dd>{eventItem.seats_available} seats available</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">
            Ticket Price
          </p>
          <p className="text-base font-semibold text-white">
            {formatIndianRupees(eventItem.ticket_price)}
          </p>
        </div>

        <button
          type="button"
          disabled={isBookDisabled}
          onClick={() => onBookClick(eventItem)}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed transition"
        >
          {buttonText}
        </button>
      </div>
    </article>
  );
}
