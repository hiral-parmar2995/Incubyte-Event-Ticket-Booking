import { useEffect, useState, type FormEvent } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { EventItem } from '../types';
import { getEventFallbackGradient, getEventImage } from '../utils/eventMedia';
import { formatCurrency, formatDateTime } from '../utils/format';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

const PRESET_COUNTS = [1, 2, 4] as const;

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const total = tickets * event.ticketPrice;
  const imageSrc = getEventImage(event.category, event.code);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  function clampTickets(next: number) {
    return Math.min(event.seatsAvailable, Math.max(1, next));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl">
        <div className="relative h-44 w-full bg-zinc-900">
          {!imgError ? (
            <img
              src={imageSrc}
              alt={`${event.name} venue`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className={`h-full w-full bg-gradient-to-br ${getEventFallbackGradient(event.category)}`}
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="absolute top-3 right-3 rounded-lg bg-black/45 p-1.5 text-white backdrop-blur-xs transition-colors hover:bg-black/70"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-xs font-medium text-white/80">
              <span className="capitalize">{event.category}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{event.code}</span>
            </p>
            <h2 id="book-modal-title" className="mt-1 font-display text-xl font-bold leading-snug">
              {event.name}
            </h2>
            <p className="mt-0.5 text-xs text-white/85 tabular-nums">
              {event.venue} · {formatDateTime(event.startsAt)}
            </p>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ticket-count" className="block text-sm font-medium text-zinc-700">
                  Number of Tickets (max {event.seatsAvailable})
                </label>
                <div className="flex items-center gap-1">
                  {PRESET_COUNTS.filter((count) => count <= event.seatsAvailable).map((count) => (
                    <button
                      key={count}
                      type="button"
                      disabled={submitting}
                      onClick={() => setTickets(count)}
                      className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums transition-colors ${
                        tickets === count
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                      }`}
                    >
                      {count}×
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTickets((prev) => clampTickets(prev - 1))}
                  disabled={tickets <= 1 || submitting}
                  aria-label="Decrease ticket count"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  step={1}
                  required
                  value={tickets}
                  onChange={(e) => setTickets(clampTickets(Number(e.target.value) || 1))}
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-center text-sm font-semibold tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setTickets((prev) => clampTickets(prev + 1))}
                  disabled={tickets >= event.seatsAvailable || submitting}
                  aria-label="Increase ticket count"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
              <div className="flex items-center justify-between text-zinc-600">
                <span>
                  {formatCurrency(event.ticketPrice)} × {tickets}{' '}
                  {tickets === 1 ? 'ticket' : 'tickets'}
                </span>
                <span className="tabular-nums">{formatCurrency(total)}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-zinc-950">Total Price</span>
                <span className="text-xl font-semibold text-zinc-950 tabular-nums">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 whitespace-nowrap transition-colors hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
