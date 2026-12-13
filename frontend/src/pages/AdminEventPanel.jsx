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
      <div className="liquid-glass-surface rounded-2xl p-6">
        <h1 className="text-xl font-semibold tracking-tight text-white">
          {editingEventId !== null ? "Edit Event" : "Create New Event"}
        </h1>
        <p className="text-xs text-zinc-400 mt-1 mb-5">
          Manage event listings, ticket pricing in INR (₹), and seat inventory.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmitEvent}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <input
            type="text"
            required
            placeholder="Event Code (e.g. EVT-101)"
            value={formValues.event_code}
            onChange={(e) => handleFieldChange("event_code", e.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <input
            type="text"
            required
            placeholder="Event Name"
            value={formValues.name}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <input
            type="text"
            required
            placeholder="Venue"
            value={formValues.venue}
            onChange={(e) => handleFieldChange("venue", e.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
          />

          <select
            value={formValues.category}
            onChange={(e) => handleFieldChange("category", e.target.value)}
            aria-label="Event category"
            className="rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="other">Other</option>
          </select>

          <input
            type="datetime-local"
            required
            aria-label="Event date and time"
            value={formValues.date_time}
            onChange={(e) => handleFieldChange("date_time", e.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white focus:border-emerald-400/50 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="Price (₹)"
              value={formValues.ticket_price}
              onChange={(e) => handleFieldChange("ticket_price", e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
            />
            <input
              type="number"
              required
              min="0"
              placeholder="Seats"
              value={formValues.seats_available}
              onChange={(e) =>
                handleFieldChange("seats_available", e.target.value)
              }
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition"
            >
              {editingEventId !== null ? "Save Changes" : "Create Event"}
            </button>
            {editingEventId !== null ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10 transition"
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="liquid-glass-surface rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Manage Events ({eventsList.length})
        </h2>

        {isLoading ? (
          <p className="text-xs text-zinc-400">Loading events...</p>
        ) : eventsList.length === 0 ? (
          <p className="text-xs text-zinc-400">No events created yet.</p>
        ) : (
          <div className="space-y-3">
            {eventsList.map((eventItem) => (
              <div
                key={eventItem.id}
                className="rounded-2xl border border-white/10 bg-black/30 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {eventItem.name}{" "}
                    <span className="ml-1.5 text-xs font-mono text-zinc-400">
                      ({eventItem.event_code})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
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
                      className="w-20 rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(eventItem.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Seats</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(eventItem)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 transition"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(eventItem.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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
