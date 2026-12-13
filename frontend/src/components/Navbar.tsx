import { LogOut, Ticket } from 'lucide-react';
import type { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navLinkClass = (tab: ActiveTab) =>
    `relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 ${
      activeTab === tab
        ? 'text-zinc-950 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-rose-600'
        : 'text-zinc-500 hover:text-zinc-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
        >
          <Ticket className="h-5 w-5 text-rose-600" aria-hidden="true" />
          <span className="font-display text-xl font-bold tracking-tight text-zinc-950">
            StagePass
          </span>
        </button>

        <nav className="flex items-center gap-7 overflow-x-auto" aria-label="Primary navigation">
          <button
            type="button"
            className={navLinkClass('events')}
            onClick={() => onSelectTab('events')}
          >
            Upcoming Events
          </button>
          <button
            type="button"
            className={navLinkClass('bookings')}
            onClick={() => onSelectTab('bookings')}
          >
            My Bookings
          </button>
          {user.role === 'ADMIN' && (
            <button
              type="button"
              className={navLinkClass('admin')}
              onClick={() => onSelectTab('admin')}
            >
              Admin Studio
            </button>
          )}
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          <span className="hidden text-sm font-medium text-zinc-700 sm:inline">
            {user.name}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 whitespace-nowrap shrink-0 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
