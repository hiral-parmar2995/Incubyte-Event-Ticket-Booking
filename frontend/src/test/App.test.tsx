import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import type { BookingItem, EventItem, User } from '../types';

const mockUser: User = {
  id: 'u-1',
  name: 'Hiral Patel',
  email: 'Hiral@example.com',
  role: 'USER',
};

const mockAdmin: User = {
  id: 'a-1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'ADMIN',
};

const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString();
const pastDate = new Date(Date.now() - 2 * 86400_000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'e-1',
    code: 'CON-101',
    name: 'Indie Horizon Live',
    venue: 'Riverfront Arena',
    category: 'concert',
    startsAt: futureDate,
    ticketPrice: 50,
    seatsAvailable: 12,
  },
  {
    id: 'e-2',
    code: 'TECH-202',
    name: 'Sold Out Conf',
    venue: 'Expo Center',
    category: 'conference',
    startsAt: futureDate,
    ticketPrice: 90,
    seatsAvailable: 0,
  },
  {
    id: 'e-3',
    code: 'OLD-303',
    name: 'Started Show',
    venue: 'Town Hall',
    category: 'theatre',
    startsAt: pastDate,
    ticketPrice: 30,
    seatsAvailable: 10,
  },
];

const sampleBookings: BookingItem[] = [
  {
    id: 'b-1',
    userId: 'u-1',
    eventId: 'e-1',
    tickets: 2,
    totalPrice: 100,
    bookedAt: new Date().toISOString(),
    status: 'CONFIRMED',
    event: {
      id: 'e-1',
      code: 'CON-101',
      name: 'Indie Horizon Live',
      venue: 'Riverfront Arena',
      category: 'concert',
      startsAt: futureDate,
      ticketPrice: 50,
    },
  },
  {
    id: 'b-2',
    userId: 'u-1',
    eventId: 'e-3',
    tickets: 1,
    totalPrice: 30,
    bookedAt: new Date().toISOString(),
    status: 'CANCELLED',
    event: {
      id: 'e-3',
      code: 'OLD-303',
      name: 'Started Show',
      venue: 'Town Hall',
      category: 'theatre',
      startsAt: pastDate,
      ticketPrice: 30,
    },
  },
];

function mockFetchHandlers(overrides?: Partial<Record<string, unknown>>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url.endsWith('/api/auth/login') && method === 'POST') {
      const user = overrides?.loginUser ?? mockUser;
      return new Response(JSON.stringify({ token: 'jwt-token', user }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.endsWith('/api/auth/me')) {
      return new Response(JSON.stringify({ user: overrides?.loginUser ?? mockUser }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/api/events/search')) {
      return new Response(JSON.stringify({ events: [sampleEvents[0]] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.endsWith('/api/events') && method === 'GET') {
      return new Response(JSON.stringify({ events: sampleEvents }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/api/events/e-1/book') && method === 'POST') {
      return new Response(JSON.stringify({ booking: sampleBookings[0] }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.endsWith('/api/bookings/me')) {
      return new Response(JSON.stringify({ bookings: sampleBookings }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/api/bookings/b-1/cancel') && method === 'POST') {
      return new Response(
        JSON.stringify({ booking: { ...sampleBookings[0], status: 'CANCELLED' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ events: sampleEvents }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('Event Ticket Booking SPA', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('logs in a user, disables Book on sold-out/started events, and books tickets', async () => {
    const fetchMock = mockFetchHandlers();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(<App />);

    await user.type(screen.getByLabelText(/email/i), 'Hiral@example.com');
    await user.type(screen.getByLabelText(/password/i), 'User1234!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Indie Horizon Live')).toBeInTheDocument();
    });

    // Regular user must not see Admin Studio tab.
    expect(screen.queryByRole('button', { name: /admin studio/i })).not.toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /^(book|sold out|event started)$/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]!);
    expect(screen.getByText(/confirm booking/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/e-1/book'),
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('navigates to My Bookings and only shows Cancel on cancellable bookings', async () => {
    const fetchMock = mockFetchHandlers();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('stagepass_token', 'jwt-token');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Indie Horizon Live')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('CON-101')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]!);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/bookings/b-1/cancel'),
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('shows Admin Studio for ADMIN users', async () => {
    const fetchMock = mockFetchHandlers({ loginUser: mockAdmin });
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('stagepass_token', 'admin-jwt');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /admin studio/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /admin studio/i }));
    expect(screen.getByText(/create new event/i)).toBeInTheDocument();
  });

  it('submits search filters to /api/events/search', async () => {
    const fetchMock = mockFetchHandlers();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('stagepass_token', 'jwt-token');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Indie Horizon Live')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event name/i), 'Indie');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /search events/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/search?name=Indie&category=concert'),
        expect.any(Object),
      );
    });
  });

  it('updates booking total via ticket stepper and supports quick category filtering', async () => {
    const fetchMock = mockFetchHandlers();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('stagepass_token', 'jwt-token');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Indie Horizon Live')).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('button', { name: /^book$/i })[0]!);
    await user.click(screen.getByRole('button', { name: /increase ticket count/i }));
    expect(screen.getByText('$100.00', { selector: 'span.text-xl' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close booking dialog/i }));

    await user.click(screen.getByRole('button', { name: /^concert$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/search?category=concert'),
        expect.any(Object),
      );
    });
  });

  it('toggles advanced filters, sorts events, and opens the 3D pass in My Bookings', async () => {
    const fetchMock = mockFetchHandlers();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('stagepass_token', 'jwt-token');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Indie Horizon Live')).toBeInTheDocument();
    });

    expect(screen.queryByLabelText(/venue/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /more filters/i }));
    expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/sort/i), 'price-desc');
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings[0]).toHaveTextContent('Sold Out Conf');

    await user.click(screen.getByRole('button', { name: /my bookings/i }));
    await waitFor(() => {
      expect(screen.getByText('CON-101')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view ticket/i }));
    expect(screen.getByText(/reference/i)).toBeInTheDocument();
  });
});
