import type {
  AuthSession,
  BookingItem,
  EventInput,
  EventItem,
  EventSearchParams,
  User,
} from '../types';

function resolveApiBase(): string {
  const configured = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '');
  if (!configured) return '';
  if (typeof window !== 'undefined') {
    const isLocalOrigin = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);
    if (!isLocalOrigin && pointsToLocalhost) {
      return '';
    }
  }
  return configured;
}

const API_BASE = resolveApiBase();

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  const requestInit: RequestInit = {
    credentials: 'same-origin',
    redirect: 'manual',
    ...init,
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, requestInit);
      if (res.type === 'opaqueredirect' || res.status === 0) {
        throw new ApiError(
          'Your preview session requires re-verification (or third-party cookies are blocked in this iframe). Reload the page or open the app in a new tab.',
          401,
          'SESSION_REDIRECT',
        );
      }
      if ((res.status === 502 || res.status === 503) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      return res;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }

  const detail = lastError instanceof Error && lastError.message ? ` (${lastError.message})` : '';
  throw new ApiError(
    `Unable to reach the StagePass server${detail}. Please try again.`,
    0,
    'NETWORK_ERROR',
  );
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetchWithRetry(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data?.error?.code);
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthSession> {
    return request<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthSession> {
    return request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string): Promise<{ user: User }> {
    return request<{ user: User }>('/api/auth/me', {}, token);
  },

  listEvents(token: string, includePast = false): Promise<{ events: EventItem[] }> {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/api/events${query}`, {}, token);
  },

  searchEvents(token: string, params: EventSearchParams): Promise<{ events: EventItem[] }> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value.trim() !== '') {
        query.set(key, value.trim());
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(
      `/api/events/search${qs ? `?${qs}` : ''}`,
      {},
      token,
    );
  },

  createEvent(token: string, payload: EventInput): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      '/api/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },

  updateEvent(
    token: string,
    eventId: string,
    payload: Partial<EventInput>,
  ): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      `/api/events/${eventId}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    );
  },

  deleteEvent(token: string, eventId: string): Promise<void> {
    return request<void>(`/api/events/${eventId}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, eventId: string, seats: number): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      `/api/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token,
    );
  },

  bookTickets(token: string, eventId: string, tickets: number): Promise<{ booking: BookingItem }> {
    return request<{ booking: BookingItem }>(
      `/api/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token,
    );
  },

  listMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
    return request<{ bookings: BookingItem[] }>('/api/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: string): Promise<{ booking: BookingItem }> {
    return request<{ booking: BookingItem }>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    );
  },
};
