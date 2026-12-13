import { useState, type FormEvent } from 'react';
import { Ticket } from 'lucide-react';
import { api } from '../api/client';
import type { AuthSession } from '../types';
import { HERO_STAGE_IMAGE } from '../utils/eventMedia';

interface AuthViewProps {
  onSuccess: (session: AuthSession) => void;
}

export function AuthView({ onSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imgError, setImgError] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const session =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      await onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete authentication');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role: 'USER' | 'ADMIN') {
    setMode('login');
    setError(null);
    if (role === 'ADMIN') {
      setEmail('admin@stagepass.dev');
      setPassword('Admin123!');
    } else {
      setEmail('Hiral@stagepass.dev');
      setPassword('User1234!');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-10">
      <div className="grid w-full max-w-5xl items-stretch overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm md:grid-cols-12">
        <aside className="relative min-h-[260px] overflow-hidden bg-zinc-950 text-white md:col-span-6">
          {!imgError ? (
            <img
              src={HERO_STAGE_IMAGE}
              alt="Sold-out concert hall illuminated by warm stage spotlights"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-stone-900 to-black" />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30"
            aria-hidden="true"
          />

          <div className="relative flex h-full flex-col justify-between p-8 sm:p-10">
            <div className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-rose-500" aria-hidden="true" />
              <span className="font-display text-xl font-bold tracking-tight text-white">
                StagePass
              </span>
            </div>

            <div className="mt-24 md:mt-0">
              <p className="text-xs font-medium tracking-wide text-rose-300">
                Direct Box Office
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight text-white sm:text-3xl">
                Your seat at the next unforgettable show.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-zinc-200">
                Browse live concerts, conferences, sports, and theatre with transparent face-value
                pricing and instant digital tickets.
              </p>
            </div>
          </div>
        </aside>

        <section className="flex flex-col justify-center p-8 sm:p-10 md:col-span-6">
          <div
            className="inline-flex self-start rounded-lg border border-zinc-200 bg-zinc-100 p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                mode === 'login'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                mode === 'register'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-zinc-950">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            {mode === 'login'
              ? 'Sign in to book upcoming shows and manage your tickets.'
              : 'Join StagePass to reserve seats in seconds.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              <p>{error}</p>
              {(error.includes('third-party cookies') || error.includes('Unable to reach')) && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="font-semibold underline hover:text-rose-950"
                  >
                    Reload page
                  </button>
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline hover:text-rose-950"
                  >
                    Open in new tab
                  </a>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-zinc-700">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Hiral Parmar"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-zinc-700">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-zinc-700">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <div className="mt-6 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
            <span>Demo accounts: </span>
            <button
              type="button"
              onClick={() => fillDemo('USER')}
              className="font-medium text-zinc-800 underline underline-offset-2 hover:text-rose-600"
            >
              Member
            </button>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="font-medium text-zinc-800 underline underline-offset-2 hover:text-rose-600"
            >
              Admin
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
