import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { api, ApiError } from './api/client';
import type {
  AuthSession,
  BookingItem,
  EventInput,
  EventItem,
  EventSearchParams,
  User,
} from './types';
import { AuthView } from './components/AuthView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { EventSearchBar } from './components/EventSearchBar';
import { EventCard } from './components/EventCard';
import { BookModal } from './components/BookModal';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminPanel } from './components/AdminPanel';

const TOKEN_STORAGE_KEY = 'stagepass_token';

interface Toast {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState(Boolean(token));
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingTarget, setBookingTarget] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((type: Toast['type'], message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab('events');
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

  async function handleAuthSuccess(session: AuthSession) {
    localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    setActiveTab('events');
    await refreshEvents(session.token, session.user);
  }

  async function handleTabChange(tab: ActiveTab) {
    setActiveTab(tab);
    if (!token || !user) return;
    if (tab === 'bookings') {
      await refreshBookings(token);
    } else if (tab === 'events' || tab === 'admin') {
      await refreshEvents(token, user);
    }
  }

  async function handleSearch(params: EventSearchParams) {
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
  }

  async function handleConfirmBooking(eventId: string, tickets: number) {
    if (!token || !user) return;
    await api.bookTickets(token, eventId, tickets);
    setBookingTarget(null);
    showToast('success', `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} successfully!`);
    await refreshEvents(token, user);
  }

  async function handleCancelBooking(bookingId: string) {
    if (!token || !user) return;
    try {
      await api.cancelBooking(token, bookingId);
      showToast('success', 'Booking cancelled and seats returned.');
      await Promise.all([refreshBookings(token), refreshEvents(token, user)]);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Unable to cancel booking');
    }
  }

  async function handleCreateEvent(input: EventInput) {
    if (!token || !user) return;
    await api.createEvent(token, input);
    showToast('success', 'Event created.');
    await refreshEvents(token, user);
  }

  async function handleUpdateEvent(id: string, input: Partial<EventInput>) {
    if (!token || !user) return;
    await api.updateEvent(token, id, input);
    showToast('success', 'Event updated.');
    await refreshEvents(token, user);
  }

  async function handleDeleteEvent(id: string) {
    if (!token || !user) return;
    try {
      await api.deleteEvent(token, id);
      showToast('success', 'Event deleted.');
      await refreshEvents(token, user);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Cannot delete event');
    }
  }

  async function handleAddSeats(id: string, seats: number) {
    if (!token || !user) return;
    try {
      await api.addSeats(token, id, seats);
      showToast('success', `Added ${seats} seats.`);
      await refreshEvents(token, user);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Unable to add seats');
    }
  }

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Restoring session...
      </div>
    );
  }

  if (!token || !user) {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className={`mb-6 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Upcoming Events
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Browse live concerts, conferences, sports, and theatre near you.
              </p>
            </div>

            <EventSearchBar
              onSearch={handleSearch}
              onReset={() => refreshEvents(token, user)}
              loading={loadingEvents}
            />

            {loadingEvents ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <h3 className="text-base font-semibold text-slate-900">No matching events</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try adjusting your search filters or resetting to view all upcoming events.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBookClick={(selected) => setBookingTarget(selected)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-500">
                View your confirmed reservations or cancel before the event begins.
              </p>
            </div>
            <MyBookingsView
              bookings={bookings}
              loading={loadingBookings}
              onCancelBooking={handleCancelBooking}
            />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Studio</h1>
              <p className="mt-1 text-sm text-slate-500">
                Create events, manage inventory, and adjust seating capacity.
              </p>
            </div>
            <AdminPanel
              events={adminEvents}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </div>
        )}
      </main>

      {bookingTarget && (
        <BookModal
          event={bookingTarget}
          onClose={() => setBookingTarget(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}
