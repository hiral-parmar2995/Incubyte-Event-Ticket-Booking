import { useState } from 'react';
import { Ticket } from 'lucide-react';
import type { EventItem } from '../types';
import { getEventFallbackGradient, getEventImage } from '../utils/eventMedia';
import { formatCurrency, formatDateTime, hasEventStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const [imgError, setImgError] = useState(false);
  const started = hasEventStarted(event.startsAt);
  const soldOut = event.seatsAvailable === 0;
  const lowStock = !soldOut && event.seatsAvailable <= 10;
  const disabled = started || soldOut;
  const imageSrc = getEventImage(event.category, event.code);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
        {!imgError ? (
          <img
            src={imageSrc}
            alt={`${event.name} at ${event.venue}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className={`flex h-full w-full items-end bg-gradient-to-br ${getEventFallbackGradient(event.category)} p-4`}
          >
            <span className="font-display text-sm font-medium text-white/80">
              {event.venue}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="truncate text-xs font-medium text-zinc-500">
            <span className="capitalize text-rose-700">{event.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{event.venue}</span>
          </p>

          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug tracking-tight text-zinc-950">
            {event.name}
          </h3>

          <p className="mt-2 text-sm text-zinc-600 tabular-nums">
            {formatDateTime(event.startsAt)}
          </p>

          <p className="mt-1 text-xs font-medium tabular-nums">
            {soldOut ? (
              <span className="text-rose-700">Sold out</span>
            ) : lowStock ? (
              <span className="text-amber-700">Only {event.seatsAvailable} seats left</span>
            ) : (
              <span className="text-zinc-500">{event.seatsAvailable} seats available</span>
            )}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
          <div>
            <span className="block text-[11px] font-medium text-zinc-500">From</span>
            <span className="text-lg font-semibold tracking-tight text-zinc-950 tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onBookClick(event)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
          >
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            {started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
