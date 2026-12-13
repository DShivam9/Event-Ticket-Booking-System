import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  addEventSeats,
  createNewEvent,
  deleteExistingEvent,
  searchEventsByFilters,
  updateExistingEvent,
} from "../api/apiClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatEventDateTime, formatIndianRupees } from "../utils/formatters.js";

const INITIAL_EVENT_FORM = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  date_time: "",
  ticket_price: "",
  seats_available: "",
};

function toDateTimeLocalValue(isoString) {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const offsetMinutes = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offsetMinutes * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
}

export default function AdminEventPanel({ onActionMessage }) {
  const { accessToken } = useAuth();
  const [eventsList, setEventsList] = useState([]);
  const [formValues, setFormValues] = useState(INITIAL_EVENT_FORM);
  const [editingEventId, setEditingEventId] = useState(null);
  const [seatAdditions, setSeatAdditions] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadAllEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await searchEventsByFilters({}, accessToken);
      setEventsList(data);
    } catch (error) {
      setErrorMessage(error.message || "Failed to load events.");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const handleFieldChange = (fieldName, value) => {
    setFormValues((prev) => ({ ...prev, [fieldName]: value }));
  };

  const resetForm = () => {
    setFormValues(INITIAL_EVENT_FORM);
    setEditingEventId(null);
  };

  const handleSubmitEvent = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    const payload = {
      event_code: formValues.event_code.trim(),
      name: formValues.name.trim(),
      venue: formValues.venue.trim(),
      category: formValues.category,
      date_time: new Date(formValues.date_time).toISOString(),
      ticket_price: Number(formValues.ticket_price).toFixed(2),
      seats_available: Number(formValues.seats_available),
    };

    try {
      if (editingEventId !== null) {
        await updateExistingEvent(editingEventId, payload, accessToken);
        if (onActionMessage) {
          onActionMessage("Event updated successfully.");
        }
      } else {
        await createNewEvent(payload, accessToken);
        if (onActionMessage) {
          onActionMessage("New event created.");
        }
      }
      resetForm();
      await loadAllEvents();
    } catch (error) {
      setErrorMessage(error.message || "Failed to save event.");
    }
  };

  const handleStartEdit = (eventItem) => {
    setEditingEventId(eventItem.id);
    setFormValues({
      event_code: eventItem.event_code,
      name: eventItem.name,
      venue: eventItem.venue,
      category: eventItem.category,
      date_time: toDateTimeLocalValue(eventItem.date_time),
      ticket_price: String(eventItem.ticket_price),
      seats_available: String(eventItem.seats_available),
    });
  };

  const handleAddSeats = async (eventId) => {
    setErrorMessage("");
    const seatsToAdd = Number(seatAdditions[eventId] || 0);
    if (!Number.isInteger(seatsToAdd) || seatsToAdd < 1) {
      setErrorMessage("Enter a whole number of at least 1 seat to add.");
      return;
    }

    try {
      await addEventSeats(eventId, seatsToAdd, accessToken);
      setSeatAdditions((prev) => ({ ...prev, [eventId]: "" }));
      if (onActionMessage) {
        onActionMessage(`Added ${seatsToAdd} seats.`);
      }
      await loadAllEvents();
    } catch (error) {
      setErrorMessage(error.message || "Failed to add seats.");
    }
  };

  const handleDeleteEvent = async (eventId) => {
    setErrorMessage("");
    try {
      await deleteExistingEvent(eventId, accessToken);
      if (onActionMessage) {
        onActionMessage("Event deleted.");
      }
      await loadAllEvents();
    } catch (error) {
      setErrorMessage(error.message || "Unable to delete event.");
    }
  };

  return (
    <section className="space-y-6">
      <div className="liquid-glass-surface rounded-3xl p-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {editingEventId !== null ? "Edit Event" : "Create New Event"}
        </h1>
        <p className="text-xs text-zinc-400 mt-1 mb-6">
          Manage event listings, ticket pricing in INR (₹), and seat inventory.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmitEvent}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="admin-event-code"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Event Code
            </label>
            <input
              id="admin-event-code"
              type="text"
              required
              placeholder="EVT-101"
              value={formValues.event_code}
              onChange={(e) => handleFieldChange("event_code", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="lg:col-span-5">
            <label
              htmlFor="admin-event-name"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Event Name
            </label>
            <input
              id="admin-event-name"
              type="text"
              required
              placeholder="Arijit Singh Live"
              value={formValues.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="admin-event-venue"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Venue
            </label>
            <input
              id="admin-event-venue"
              type="text"
              required
              placeholder="DY Patil Stadium, Mumbai"
              value={formValues.venue}
              onChange={(e) => handleFieldChange("venue", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="admin-event-category"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Category
            </label>
            <select
              id="admin-event-category"
              value={formValues.category}
              onChange={(e) => handleFieldChange("category", e.target.value)}
              aria-label="Event category"
              className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 min-h-[42px] text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="admin-event-datetime"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Date &amp; Time
            </label>
            <input
              id="admin-event-datetime"
              type="datetime-local"
              required
              aria-label="Event date and time"
              value={formValues.date_time}
              onChange={(e) => handleFieldChange("date_time", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="admin-event-price"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Price (₹)
            </label>
            <input
              id="admin-event-price"
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="2499"
              value={formValues.ticket_price}
              onChange={(e) => handleFieldChange("ticket_price", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white placeholder-zinc-500 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="admin-event-seats"
              className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Seats
            </label>
            <input
              id="admin-event-seats"
              type="number"
              required
              min="0"
              placeholder="50"
              value={formValues.seats_available}
              onChange={(e) =>
                handleFieldChange("seats_available", e.target.value)
              }
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 min-h-[42px] text-xs text-white placeholder-zinc-500 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-12 flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="cta-primary rounded-2xl min-h-[42px] px-5 py-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
            >
              {editingEventId !== null ? "Save Changes" : "Create Event"}
            </button>
            {editingEventId !== null ? (
              <button
                type="button"
                onClick={resetForm}
                className="cta-secondary rounded-2xl min-h-[42px] px-4 py-2.5 text-xs font-medium"
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="liquid-glass-surface rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            Manage Events ({eventsList.length})
          </h2>
        </div>

        {isLoading ? (
          <p className="text-xs text-zinc-400">Loading events...</p>
        ) : eventsList.length === 0 ? (
          <p className="text-xs text-zinc-400">No events created yet.</p>
        ) : (
          <div className="space-y-3">
            {eventsList.map((eventItem) => (
              <div
                key={eventItem.id}
                className="rounded-2xl border border-white/10 bg-black/35 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {eventItem.name}{" "}
                    <span className="ml-1.5 text-xs font-mono text-zinc-400">
                      ({eventItem.event_code})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                    {eventItem.venue} ·{" "}
                    {formatEventDateTime(eventItem.date_time)} ·{" "}
                    {formatIndianRupees(eventItem.ticket_price)} ·{" "}
                    <span className="text-zinc-200 font-medium">
                      {eventItem.seats_available} seats
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      placeholder="+Seats"
                      aria-label={`Add seats for ${eventItem.name}`}
                      value={seatAdditions[eventItem.id] || ""}
                      onChange={(e) =>
                        setSeatAdditions((prev) => ({
                          ...prev,
                          [eventItem.id]: e.target.value,
                        }))
                      }
                      className="w-20 rounded-xl border border-white/10 bg-black/45 px-2.5 py-1.5 min-h-[38px] text-xs text-white placeholder-zinc-500 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/50"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(eventItem.id)}
                      className="cta-secondary inline-flex items-center gap-1 rounded-xl min-h-[38px] px-3 py-1.5 text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Add Seats</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(eventItem)}
                    className="cta-secondary inline-flex items-center gap-1 rounded-xl min-h-[38px] px-3 py-1.5 text-xs font-medium"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(eventItem.id)}
                    className="cta-danger inline-flex items-center gap-1 rounded-xl min-h-[38px] px-3 py-1.5 text-xs font-medium"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
