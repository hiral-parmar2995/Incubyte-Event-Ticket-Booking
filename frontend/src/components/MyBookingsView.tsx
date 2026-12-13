import { useState } from 'react';
import { CheckCircle2, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { getEventFallbackGradient, getEventImage } from '../utils/eventMedia';
import { formatCurrency, formatDateTime, hasEventStarted } from '../utils/format';
import { EmptyState } from './ui/EmptyState';
import { TicketStub } from './ui/TicketStub';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
}

export function MyBookingsView({ bookings, loading, onCancelBooking }: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
      if (expandedTicketId === bookingId) {
        setExpandedTicketId(null);
      }
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading bookings">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-white p-5"
          />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={<Ticket className="h-9 w-9" aria-hidden="true" />}
        title="No bookings yet"
        description="Explore upcoming events and reserve your first seat."
      />
    );
  }

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const totalTickets = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.tickets, 0);
  const totalCommitted = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="space-y-5">
      <p className="text-sm text-zinc-600 tabular-nums">
        <span className="font-semibold text-zinc-950">{confirmedCount}</span> confirmed{' '}
        {confirmedCount === 1 ? 'reservation' : 'reservations'}
        <span aria-hidden="true"> · </span>
        <span className="font-semibold text-zinc-950">{totalTickets}</span> active{' '}
        {totalTickets === 1 ? 'ticket' : 'tickets'}
        <span aria-hidden="true"> · </span>
        <span className="font-semibold text-zinc-950">{formatCurrency(totalCommitted)}</span> total
      </p>

      <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {bookings.map((booking) => {
          const isConfirmed = booking.status === 'CONFIRMED';
          const canCancel = isConfirmed && !hasEventStarted(booking.event.startsAt);
          const isTicketOpen = expandedTicketId === booking.id;
          const imageSrc = getEventImage(booking.event.category, booking.event.code);

          return (
            <div key={booking.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-900 sm:block">
                    {!failedImages[booking.id] ? (
                      <img
                        src={imageSrc}
                        alt={booking.event.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [booking.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className={`h-full w-full bg-gradient-to-br ${getEventFallbackGradient(
                          booking.event.category,
                        )}`}
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-medium text-zinc-500">
                        {booking.event.code}
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      {isConfirmed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-500">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelled
                        </span>
                      )}
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span className="text-zinc-500 tabular-nums">
                        Booked {formatDateTime(booking.bookedAt)}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-zinc-950">
                      {booking.event.name}
                    </h3>

                    <p className="text-sm text-zinc-600 tabular-nums">
                      {booking.event.venue}
                      <span aria-hidden="true"> · </span>
                      {formatDateTime(booking.event.startsAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="mr-2 text-left sm:text-right">
                    <p className="text-xs font-medium text-zinc-500 tabular-nums">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-semibold text-zinc-950 tabular-nums">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setExpandedTicketId(isTicketOpen ? null : booking.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 whitespace-nowrap transition-colors hover:border-zinc-300 hover:bg-zinc-50"
                    >
                      <Ticket className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                      {isTicketOpen ? 'Hide Ticket' : 'View Ticket'}
                    </button>
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 whitespace-nowrap transition-colors hover:bg-rose-100 disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>

              {isConfirmed && isTicketOpen && (
                <div className="mt-4 border-t border-zinc-100 pt-4">
                  <TicketStub
                    bookingId={booking.id}
                    code={booking.event.code}
                    name={booking.event.name}
                    venue={booking.event.venue}
                    category={booking.event.category}
                    startsAt={booking.event.startsAt}
                    tickets={booking.tickets}
                    totalPrice={booking.totalPrice}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
