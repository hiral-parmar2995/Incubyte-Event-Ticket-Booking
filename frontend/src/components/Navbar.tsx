import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import type { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navButtonClass = (tab: ActiveTab) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">StagePass</span>
            <span className="ml-2 hidden rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 sm:inline">
              Live Events
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Primary navigation">
          <button
            type="button"
            className={navButtonClass('events')}
            onClick={() => onSelectTab('events')}
          >
            <Calendar className="h-4 w-4" />
            Upcoming Events
          </button>
          <button
            type="button"
            className={navButtonClass('bookings')}
            onClick={() => onSelectTab('bookings')}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
          {user.role === 'ADMIN' && (
            <button
              type="button"
              className={navButtonClass('admin')}
              onClick={() => onSelectTab('admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Studio
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">
              {user.role === 'ADMIN' ? 'Administrator' : 'Member'}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
