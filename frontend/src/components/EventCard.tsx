import { CalendarClock, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, hasEventStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-50 text-purple-700 border-purple-200',
  conference: 'bg-sky-50 text-sky-700 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  theatre: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const started = hasEventStarted(event.startsAt);
  const soldOut = event.seatsAvailable === 0;
  const disabled = started || soldOut;

  const badgeStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.code}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>

        <dl className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{formatDateTime(event.startsAt)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>
              {soldOut ? (
                <span className="font-semibold text-rose-600">Sold out</span>
              ) : event.seatsAvailable <= 10 ? (
                <span className="font-semibold text-amber-600">
                  Only {event.seatsAvailable} seats left
                </span>
              ) : (
                <span>{event.seatsAvailable} seats available</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">Ticket Price</p>
          <p className="text-xl font-bold text-slate-900">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <Ticket className="h-4 w-4" />
          {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
