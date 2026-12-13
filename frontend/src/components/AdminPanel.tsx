import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { EventInput, EventItem } from '../types';
import { formatCurrency, formatDateTime, toDateTimeLocalValue } from '../utils/format';

interface AdminPanelProps {
  events: EventItem[];
  onCreateEvent: (input: EventInput) => Promise<void>;
  onUpdateEvent: (id: string, input: Partial<EventInput>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

const emptyForm = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: '50',
  seatsAvailable: '100',
};

export function AdminPanel({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminPanelProps) {
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [seatAdditions, setSeatAdditions] = useState<Record<string, string>>({});
  const [tableFilter, setTableFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalSeats = events.reduce((sum, evt) => sum + evt.seatsAvailable, 0);
  const soldOutCount = events.filter((evt) => evt.seatsAvailable === 0).length;
  const filteredEvents = events.filter((evt) => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return true;
    return `${evt.code} ${evt.name} ${evt.venue} ${evt.category}`.toLowerCase().includes(q);
  });

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload: EventInput = {
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category.trim(),
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editing) {
        await onUpdateEvent(editing.id, payload);
        setEditing(null);
      } else {
        await onCreateEvent(payload);
      }
      setForm(emptyForm);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(event: EventItem) {
    setError(null);
    setEditing(event);
    setForm({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: toDateTimeLocalValue(event.startsAt),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  }

  function cancelEdit() {
    setEditing(null);
    setForm(emptyForm);
    setError(null);
  }

  async function handleAddSeats(eventId: string) {
    const raw = seatAdditions[eventId] ?? '25';
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) return;
    await onAddSeats(eventId, seats);
    setSeatAdditions((prev) => ({ ...prev, [eventId]: '' }));
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 divide-x divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-zinc-500">Total Events</p>
          <p className="mt-1 font-display text-2xl font-semibold text-zinc-950 tabular-nums">
            {events.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-zinc-500">Available Capacity</p>
          <p className="mt-1 font-display text-2xl font-semibold text-zinc-950 tabular-nums">
            {totalSeats.toLocaleString('en-US')} seats
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-zinc-500">Sold Out Events</p>
          <p className="mt-1 font-display text-2xl font-semibold text-zinc-950 tabular-nums">
            {soldOutCount}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950">
              {editing ? `Edit Event (${editing.code})` : 'Create New Event'}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-600">
              {editing
                ? 'Update event metadata, schedule, or pricing.'
                : 'Publish an upcoming event with a unique event code.'}
            </p>
          </div>
          {editing && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="admin-code" className="block text-xs font-medium text-zinc-700">
              Event Code
            </label>
            <input
              id="admin-code"
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="CON-2027-09"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-zinc-700">
              Event Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Symphony Night"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-venue" className="block text-xs font-medium text-zinc-700">
              Venue
            </label>
            <input
              id="admin-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Grand Auditorium"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-category" className="block text-xs font-medium text-zinc-700">
              Category
            </label>
            <select
              id="admin-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm capitalize text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label htmlFor="admin-starts" className="block text-xs font-medium text-zinc-700">
              Date &amp; Time
            </label>
            <input
              id="admin-starts"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-price" className="block text-xs font-medium text-zinc-700">
                Price ($)
              </label>
              <input
                id="admin-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-seats" className="block text-xs font-medium text-zinc-700">
                Seats
              </label>
              <input
                id="admin-seats"
                type="number"
                min={0}
                step={1}
                required
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-rose-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-zinc-950">
            Manage Events ({filteredEvents.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder="Filter inventory..."
              aria-label="Filter inventory"
              className="w-full rounded-lg border border-zinc-300 bg-white py-1.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-6 py-3">Event</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Seats</th>
                <th className="px-4 py-3">Add Seats</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredEvents.map((event) => (
                <tr key={event.id} className="transition-colors hover:bg-zinc-50/70">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-zinc-950">{event.name}</p>
                    <p className="text-xs text-zinc-500">
                      <span className="font-mono">{event.code}</span> ·{' '}
                      <span className="capitalize">{event.category}</span> · {event.venue}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-600 tabular-nums whitespace-nowrap">
                    {formatDateTime(event.startsAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-medium text-zinc-950 tabular-nums">
                    {formatCurrency(event.ticketPrice)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-zinc-950 tabular-nums">
                    {event.seatsAvailable}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Seats to add for ${event.name}`}
                        value={seatAdditions[event.id] ?? '25'}
                        onChange={(e) =>
                          setSeatAdditions((prev) => ({ ...prev, [event.id]: e.target.value }))
                        }
                        className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs tabular-nums text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="rounded-lg bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-rose-600"
                      >
                        + Add
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(event)}
                        aria-label={`Edit ${event.name}`}
                        className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(event.id)}
                        aria-label={`Delete ${event.name}`}
                        className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
