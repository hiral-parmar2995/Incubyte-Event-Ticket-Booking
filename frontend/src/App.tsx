import { useMemo, useState } from 'react';
import { ArrowUpDown, Calendar } from 'lucide-react';
import type { EventItem } from './types';
import { useToast } from './hooks/useToast';
import { useStagePassSession } from './hooks/useStagePassSession';
import { AuthView } from './components/AuthView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { EventSearchBar } from './components/EventSearchBar';
import { EventCard } from './components/EventCard';
import { BookModal } from './components/BookModal';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminPanel } from './components/AdminPanel';
import { ToastBanner } from './components/ui/ToastBanner';
import { EmptyState } from './components/ui/EmptyState';
import { HERO_STAGE_IMAGE } from './utils/eventMedia';

type EventSortOption = 'default' | 'soonest' | 'price-asc' | 'price-desc' | 'seats-desc';

export default function App() {
  const { toast, showToast, dismissToast } = useToast();
  const session = useStagePassSession(showToast);
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [bookingTarget, setBookingTarget] = useState<EventItem | null>(null);
  const [sortBy, setSortBy] = useState<EventSortOption>('default');
  const [heroImgError, setHeroImgError] = useState(false);

  const sortedEvents = useMemo(() => {
    const list = [...session.events];
    switch (sortBy) {
      case 'soonest':
        return list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
      case 'price-asc':
        return list.sort((a, b) => a.ticketPrice - b.ticketPrice);
      case 'price-desc':
        return list.sort((a, b) => b.ticketPrice - a.ticketPrice);
      case 'seats-desc':
        return list.sort((a, b) => b.seatsAvailable - a.seatsAvailable);
      case 'default':
      default:
        return list;
    }
  }, [session.events, sortBy]);

  async function handleTabChange(tab: ActiveTab) {
    setActiveTab(tab);
    if (!session.token || !session.user) return;
    if (tab === 'bookings') {
      await session.refreshBookings(session.token);
    } else if (tab === 'events' || tab === 'admin') {
      await session.refreshEvents(session.token, session.user);
    }
  }

  async function handleConfirmBooking(eventId: string, tickets: number) {
    await session.bookTickets(eventId, tickets);
    setBookingTarget(null);
  }

  function handleLogout() {
    session.handleLogout();
    setActiveTab('events');
    setBookingTarget(null);
  }

  if (session.bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-sm font-medium text-zinc-500">
        Restoring session...
      </div>
    );
  }

  if (!session.token || !session.user) {
    return (
      <AuthView
        onSuccess={async (authSession) => {
          setActiveTab('events');
          await session.handleAuthSuccess(authSession);
        }}
      />
    );
  }

  const currentToken = session.token;
  const currentUser = session.user;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900">
      <Navbar
        user={currentUser}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && <ToastBanner toast={toast} onDismiss={dismissToast} />}

        {activeTab === 'events' && (
          <div className="space-y-8">
            <section className="relative overflow-hidden rounded-2xl bg-zinc-950">
              {!heroImgError ? (
                <img
                  src={HERO_STAGE_IMAGE}
                  alt="Live band performing under warm stage spotlights in a packed music hall"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-64 w-full object-cover object-center sm:h-72 lg:h-80"
                />
              ) : (
                <div className="h-64 w-full bg-gradient-to-r from-zinc-950 via-stone-900 to-zinc-900 sm:h-72 lg:h-80" />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15"
                aria-hidden="true"
              />
              <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10">
                <p className="text-xs font-medium tracking-wide text-rose-300">
                  Direct Box Office
                </p>
                <h1 className="mt-1.5 max-w-2xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Live nights worth showing up for.
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">
                  Reserve verified seats for concerts, tech summits, matches, and theatre at face
                  value with instant confirmation.
                </p>
              </div>
            </section>

            <EventSearchBar
              onSearch={session.searchEvents}
              onReset={() => session.refreshEvents(currentToken, currentUser)}
              loading={session.loadingEvents}
            />

            {session.loadingEvents ? (
              <div
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                aria-busy="true"
                aria-label="Loading events"
              >
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-80 animate-pulse rounded-xl border border-zinc-200 bg-white"
                  />
                ))}
              </div>
            ) : sortedEvents.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-9 w-9" aria-hidden="true" />}
                title="No matching events"
                description="Try adjusting your search filters or resetting to view all upcoming events."
                action={
                  <button
                    type="button"
                    onClick={() => session.refreshEvents(currentToken, currentUser)}
                    className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Show All Upcoming Events
                  </button>
                }
              />
            ) : (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold tracking-tight text-zinc-950">
                      Upcoming Events
                    </h2>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {sortedEvents.length} {sortedEvents.length === 1 ? 'show' : 'shows'} available
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                    <label htmlFor="sort-events" className="text-xs font-medium text-zinc-600">
                      Sort
                    </label>
                    <select
                      id="sort-events"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as EventSortOption)}
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
                    >
                      <option value="default">Recommended</option>
                      <option value="soonest">Soonest first</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="seats-desc">Most seats</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {sortedEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onBookClick={(selected) => setBookingTarget(selected)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                My Bookings
              </h1>
              <p className="mt-1 text-sm text-zinc-600">
                Access your confirmed digital tickets or cancel before an event starts.
              </p>
            </div>
            <MyBookingsView
              bookings={session.bookings}
              loading={session.loadingBookings}
              onCancelBooking={session.cancelBooking}
            />
          </div>
        )}

        {activeTab === 'admin' && currentUser.role === 'ADMIN' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                Admin Studio
              </h1>
              <p className="mt-1 text-sm text-zinc-600">
                Create events, manage inventory, and adjust seating capacity.
              </p>
            </div>
            <AdminPanel
              events={session.adminEvents}
              onCreateEvent={session.createEvent}
              onUpdateEvent={session.updateEvent}
              onDeleteEvent={session.deleteEvent}
              onAddSeats={session.addSeats}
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
