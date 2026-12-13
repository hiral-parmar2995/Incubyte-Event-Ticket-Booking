import { useState } from 'react';
import { CalendarClock, MapPin, Ticket } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, hasEventStarted } from '../utils/format';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
}

export function MyBookingsView({ bookings, loading, onCancelBooking }: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading your bookings...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Ticket className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-500">
          Explore upcoming events and reserve your first seat.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const canCancel =
          booking.status === 'CONFIRMED' && !hasEventStarted(booking.event.startsAt);

        return (
          <div
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                  {booking.event.code}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    booking.status === 'CONFIRMED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {booking.event.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4 text-slate-400" />
                  {formatDateTime(booking.event.startsAt)}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Booked {formatDateTime(booking.bookedAt)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
              <div className="text-left sm:text-right">
                <p className="text-sm font-semibold text-slate-900">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="text-lg font-bold text-indigo-600">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  disabled={cancellingId === booking.id}
                  onClick={() => handleCancel(booking.id)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
