import { formatCurrency, formatDateTime } from '../../utils/format';

interface TicketStubProps {
  bookingId: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  tickets: number;
  totalPrice: number;
}

/**
 * Clean perforated box-office e-ticket stub rendered on demand for confirmed bookings.
 */
export function TicketStub({
  bookingId,
  code,
  name,
  venue,
  category,
  startsAt,
  tickets,
  totalPrice,
}: TicketStubProps) {
  const shortRef = bookingId.slice(0, 8).toUpperCase();

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50/70">
      <div className="flex flex-col sm:flex-row">
        <div className="flex-1 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <span className="font-medium capitalize text-rose-700">{category}</span>
            <span className="font-mono">{code}</span>
          </div>
          <p className="mt-1.5 font-display text-base font-bold text-zinc-950">{name}</p>
          <p className="mt-1 text-xs text-zinc-600">
            {venue} · <span className="tabular-nums">{formatDateTime(startsAt)}</span>
          </p>

          <div className="mt-4 flex flex-wrap gap-6 border-t border-zinc-200/80 pt-3 text-xs">
            <div>
              <span className="block text-zinc-500">Admit</span>
              <span className="font-semibold text-zinc-950 tabular-nums">
                {tickets} {tickets === 1 ? 'Guest' : 'Guests'}
              </span>
            </div>
            <div>
              <span className="block text-zinc-500">Paid</span>
              <span className="font-semibold text-zinc-950 tabular-nums">
                {formatCurrency(totalPrice)}
              </span>
            </div>
            <div>
              <span className="block text-zinc-500">Reference</span>
              <span className="font-mono font-semibold text-zinc-950">#{shortRef}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-row items-center justify-between border-t border-dashed border-zinc-300 bg-white px-5 py-3 sm:w-36 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l">
          <div className="flex h-8 items-end gap-0.5 sm:h-12" aria-hidden="true">
            {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 3, 2, 1].map((w, idx) => (
              <span
                key={idx}
                className="h-full bg-zinc-900"
                style={{ width: `${w}px`, opacity: idx % 3 === 0 ? 0.9 : 0.7 }}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] font-medium text-zinc-500 sm:mt-2">
            SP-{shortRef}
          </span>
        </div>
      </div>
    </div>
  );
}
