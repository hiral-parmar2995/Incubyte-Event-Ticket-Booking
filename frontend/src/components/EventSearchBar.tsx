import { useState, type FormEvent } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { EventSearchParams } from '../types';

interface EventSearchBarProps {
  onSearch: (params: EventSearchParams) => void;
  onReset: () => void;
  loading: boolean;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'] as const;

export function EventSearchBar({ onSearch, onReset, loading }: EventSearchBarProps) {
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [filters, setFilters] = useState<EventSearchParams>({
    name: '',
    venue: '',
    category: '',
    startDate: '',
    endDate: '',
    minPrice: '',
    maxPrice: '',
  });

  const activeAdvancedCount = [
    filters.venue,
    filters.minPrice,
    filters.maxPrice,
    filters.startDate,
    filters.endDate,
  ].filter((val) => Boolean(val && val.trim() !== '')).length;

  const hasAnyFilter =
    activeAdvancedCount > 0 ||
    Boolean(filters.name && filters.name.trim() !== '') ||
    Boolean(filters.category && filters.category.trim() !== '');

  function updateField(field: keyof EventSearchParams, value: string) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  function handleCategoryQuickFilter(cat: string) {
    const next = { ...filters, category: cat };
    setFilters(next);
    onSearch(next);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch(filters);
  }

  function handleReset() {
    setFilters({
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    });
    onReset();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Quick genre filter"
        >
          {CATEGORIES.map((cat) => {
            const active = (filters.category ?? '') === cat;
            return (
              <button
                key={cat || 'all'}
                type="button"
                disabled={loading}
                onClick={() => handleCategoryQuickFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                }`}
              >
                {cat || 'All Events'}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowMoreFilters((prev) => !prev)}
          aria-expanded={showMoreFilters}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap transition-colors hover:border-zinc-300 hover:bg-zinc-50"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          {showMoreFilters ? 'Hide filters' : 'More filters'}
          {activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <label htmlFor="filter-name" className="block text-xs font-medium text-zinc-700">
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name ?? ''}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="Search by artist, show, or event..."
            className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="filter-category" className="block text-xs font-medium text-zinc-700">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm capitalize text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat : 'All categories'}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 sm:col-span-4">
          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 whitespace-nowrap transition-colors hover:bg-zinc-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-rose-700 disabled:opacity-60 sm:flex-initial"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Search Events
          </button>
        </div>
      </div>

      {showMoreFilters && (
        <div className="mt-4 grid gap-3.5 border-t border-zinc-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-venue" className="block text-xs font-medium text-zinc-700">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="City or venue..."
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-zinc-700">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.minPrice ?? ''}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder="0"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-zinc-700">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.maxPrice ?? ''}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder="500"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-start-date" className="block text-xs font-medium text-zinc-700">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => updateField('startDate', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="block text-xs font-medium text-zinc-700">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => updateField('endDate', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums text-zinc-900 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
          </div>
        </div>
      )}
    </form>
  );
}
