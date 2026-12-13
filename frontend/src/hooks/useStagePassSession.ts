import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type {
  AuthSession,
  BookingItem,
  EventInput,
  EventItem,
  EventSearchParams,
  User,
} from '../types';
import type { ToastMessage } from './useToast';
import { safeStorage } from '../utils/storage';

const TOKEN_STORAGE_KEY = 'stagepass_token';

type ShowToastFn = (type: ToastMessage['type'], message: string) => void;

export function useStagePassSession(showToast: ShowToastFn) {
  const [token, setToken] = useState<string | null>(() =>
    safeStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState(Boolean(token));

  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const handleLogout = useCallback(() => {
    safeStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
  }, []);

  const refreshEvents = useCallback(
    async (authToken: string, currentUser: User) => {
      setLoadingEvents(true);
      try {
        const { events: upcoming } = await api.listEvents(authToken, false);
        setEvents(upcoming);
        if (currentUser.role === 'ADMIN') {
          const { events: all } = await api.listEvents(authToken, true);
          setAdminEvents(all);
        }
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Failed to load events');
      } finally {
        setLoadingEvents(false);
      }
    },
    [showToast],
  );

  const refreshBookings = useCallback(
    async (authToken: string) => {
      setLoadingBookings(true);
      try {
        const { bookings: list } = await api.listMyBookings(authToken);
        setBookings(list);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Failed to load bookings');
      } finally {
        setLoadingBookings(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (!token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const { user: me } = await api.getMe(token);
        if (cancelled) return;
        setUser(me);
        await refreshEvents(token, me);
      } catch {
        if (!cancelled) {
          handleLogout();
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, refreshEvents, handleLogout]);

  const handleAuthSuccess = useCallback(
    async (session: AuthSession) => {
      safeStorage.setItem(TOKEN_STORAGE_KEY, session.token);
      setToken(session.token);
      setUser(session.user);
      await refreshEvents(session.token, session.user);
    },
    [refreshEvents],
  );

  const searchEvents = useCallback(
    async (params: EventSearchParams) => {
      if (!token) return;
      setLoadingEvents(true);
      try {
        const { events: results } = await api.searchEvents(token, params);
        setEvents(results);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Search failed');
      } finally {
        setLoadingEvents(false);
      }
    },
    [token, showToast],
  );

  const bookTickets = useCallback(
    async (eventId: string, tickets: number) => {
      if (!token || !user) return;
      await api.bookTickets(token, eventId, tickets);
      showToast('success', `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} successfully.`);
      await refreshEvents(token, user);
    },
    [token, user, showToast, refreshEvents],
  );

  const cancelBooking = useCallback(
    async (bookingId: string) => {
      if (!token || !user) return;
      try {
        await api.cancelBooking(token, bookingId);
        showToast('success', 'Booking cancelled and seats restored.');
        await Promise.all([refreshBookings(token), refreshEvents(token, user)]);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Unable to cancel booking');
      }
    },
    [token, user, showToast, refreshBookings, refreshEvents],
  );

  const createEvent = useCallback(
    async (input: EventInput) => {
      if (!token || !user) return;
      await api.createEvent(token, input);
      showToast('success', 'Event published.');
      await refreshEvents(token, user);
    },
    [token, user, showToast, refreshEvents],
  );

  const updateEvent = useCallback(
    async (id: string, input: Partial<EventInput>) => {
      if (!token || !user) return;
      await api.updateEvent(token, id, input);
      showToast('success', 'Event updated.');
      await refreshEvents(token, user);
    },
    [token, user, showToast, refreshEvents],
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (!token || !user) return;
      try {
        await api.deleteEvent(token, id);
        showToast('success', 'Event deleted.');
        await refreshEvents(token, user);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Cannot delete event');
      }
    },
    [token, user, showToast, refreshEvents],
  );

  const addSeats = useCallback(
    async (id: string, seats: number) => {
      if (!token || !user) return;
      try {
        await api.addSeats(token, id, seats);
        showToast('success', `Added ${seats} seats to event capacity.`);
        await refreshEvents(token, user);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Unable to add seats');
      }
    },
    [token, user, showToast, refreshEvents],
  );

  return {
    token,
    user,
    bootstrapping,
    events,
    adminEvents,
    bookings,
    loadingEvents,
    loadingBookings,
    handleAuthSuccess,
    handleLogout,
    refreshEvents,
    refreshBookings,
    searchEvents,
    bookTickets,
    cancelBooking,
    createEvent,
    updateEvent,
    deleteEvent,
    addSeats,
  };
}
