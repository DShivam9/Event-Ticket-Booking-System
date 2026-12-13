const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const AUTH_STORAGE_KEY = "event_booking_auth_v1";

export function loadStoredSession() {
  try {
    const rawValue = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!rawValue) {
      return null;
    }
    const parsed = JSON.parse(rawValue);
    if (!parsed || typeof parsed.accessToken !== "string" || !parsed.user) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(accessToken, user) {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ accessToken, user })
  );
}

export function clearStoredSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

async function sendApiRequest(path, options = {}, accessToken = null) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && accessToken) {
      clearStoredSession();
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    const message =
      (payload && payload.detail) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function registerUserAccount(fullName, email, password) {
  return sendApiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      full_name: fullName,
      email,
      password,
    }),
  });
}

export function loginUserAccount(email, password) {
  return sendApiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function fetchUpcomingEvents(accessToken, signal) {
  return sendApiRequest("/api/events", { method: "GET", signal }, accessToken);
}

export function searchEventsByFilters(filters, accessToken, signal) {
  const queryParams = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      queryParams.set(key, String(value));
    }
  });
  const queryString = queryParams.toString();
  const endpoint = queryString
    ? `/api/events/search?${queryString}`
    : "/api/events/search";
  return sendApiRequest(endpoint, { method: "GET", signal }, accessToken);
}

export function createNewEvent(eventPayload, accessToken) {
  return sendApiRequest(
    "/api/events",
    {
      method: "POST",
      body: JSON.stringify(eventPayload),
    },
    accessToken
  );
}

export function updateExistingEvent(eventId, eventPayload, accessToken) {
  return sendApiRequest(
    `/api/events/${eventId}`,
    {
      method: "PUT",
      body: JSON.stringify(eventPayload),
    },
    accessToken
  );
}

export function deleteExistingEvent(eventId, accessToken) {
  return sendApiRequest(
    `/api/events/${eventId}`,
    { method: "DELETE" },
    accessToken
  );
}

export function addEventSeats(eventId, seats, accessToken) {
  return sendApiRequest(
    `/api/events/${eventId}/add-seats`,
    {
      method: "POST",
      body: JSON.stringify({ seats }),
    },
    accessToken
  );
}

export function bookEventTickets(eventId, tickets, accessToken) {
  return sendApiRequest(
    `/api/events/${eventId}/book`,
    {
      method: "POST",
      body: JSON.stringify({ tickets }),
    },
    accessToken
  );
}

export function fetchMyBookings(accessToken) {
  return sendApiRequest("/api/bookings/me", { method: "GET" }, accessToken);
}

export function cancelUserBooking(bookingId, accessToken) {
  return sendApiRequest(
    `/api/bookings/${bookingId}/cancel`,
    { method: "POST" },
    accessToken
  );
}
