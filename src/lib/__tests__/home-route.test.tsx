import { Suspense } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeRoute } from '@/App';

const mocks = vi.hoisted(() => ({
  auth: { user: null as { id: string } | null, loading: false },
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mocks.auth,
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/pages/Landing', () => ({ default: () => <div>Public landing page</div> }));
vi.mock('@/pages/Index', () => ({ default: () => <div>Staff dashboard</div> }));

function openHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/dashboard" element={<div>Dashboard route</div>} />
        </Routes>
      </Suspense>
    </MemoryRouter>,
  );
}

describe('Home route', () => {
  beforeEach(() => {
    mocks.auth = { user: null, loading: false };
  });

  it('keeps logged-out visitors on the public landing page', async () => {
    openHome();
    expect(await screen.findByText('Public landing page')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard route')).not.toBeInTheDocument();
  });

  it('redirects signed-in staff to the dashboard with their saved session', () => {
    mocks.auth.user = { id: 'staff-a' };
    openHome();
    expect(screen.getByText('Dashboard route')).toBeInTheDocument();
    expect(screen.queryByText('Public landing page')).not.toBeInTheDocument();
  });
});
