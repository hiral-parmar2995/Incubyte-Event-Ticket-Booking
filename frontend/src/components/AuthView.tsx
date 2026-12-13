import { useState, type FormEvent } from 'react';
import { Sparkles, Ticket } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession } from '../types';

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const session =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      onSuccess(session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete authentication');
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
      setEmail('asha@stagepass.dev');
      setPassword('User1234!');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-5">
        <div className="flex flex-col justify-between bg-indigo-600 p-8 text-white md:col-span-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Seat Reservation
            </div>
            <div className="mt-6 flex items-center gap-2.5">
              <Ticket className="h-8 w-8" />
              <h1 className="text-2xl font-bold tracking-tight">StagePass</h1>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-indigo-100">
              Discover concerts, tech conferences, sports finals, and live theatre. Book seats in
              real time and manage your tickets effortlessly.
            </p>
          </div>

          <div className="mt-8 rounded-xl bg-indigo-700/60 p-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-indigo-200">
              Demo Credentials
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => fillDemo('USER')}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-left font-medium transition hover:bg-white/20"
              >
                Use Member Demo (asha@stagepass.dev)
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ADMIN')}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-left font-medium transition hover:bg-white/20"
              >
                Use Admin Demo (admin@stagepass.dev)
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 md:col-span-3">
          <div className="flex gap-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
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
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="mt-6 text-xl font-bold text-slate-900">
            {mode === 'login' ? 'Welcome back' : 'Join StagePass'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'login'
              ? 'Sign in to browse upcoming events and manage your bookings.'
              : 'Create a member account to reserve seats in seconds.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Asha Patel"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="asha@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
