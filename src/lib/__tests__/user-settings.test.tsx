import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserSettingsProvider, useUserSettings } from '@/hooks/useUserSettings';

const mocks = vi.hoisted(() => ({ user: { id: 'staff-a' } as { id: string } | null, read: vi.fn(), write: vi.fn(), theme: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock('next-themes', () => ({ useTheme: () => ({ setTheme: mocks.theme }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({
  select: () => ({ eq: () => ({ maybeSingle: mocks.read }) }), upsert: mocks.write,
}) } }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.user = { id: 'staff-a' };
  mocks.read.mockResolvedValue({ data: null, error: null });
  mocks.write.mockResolvedValue({ error: null });
});

describe('User setup persistence', () => {
  it('writes completion for the signed-in user and reads it after remount', async () => {
    const first = renderHook(useUserSettings, { wrapper: UserSettingsProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    await act(async () => { expect(await first.result.current.saveSettings({ onboarding_completed: true })).toBe(true); });
    const saved = mocks.write.mock.calls[0][0];
    expect(saved.user_id).toBe('staff-a');
    expect(saved.onboarding_completed).toBe(true);
    first.unmount();
    mocks.read.mockResolvedValue({ data: saved, error: null });
    const next = renderHook(useUserSettings, { wrapper: UserSettingsProvider });
    await waitFor(() => expect(next.result.current.loading).toBe(false));
    expect(next.result.current.settings.onboarding_completed).toBe(true);
  });
  it('normalizes the legacy root default to the staff dashboard', async () => {
    mocks.read.mockResolvedValue({ data: { default_landing_page: '/' }, error: null });
    const view = renderHook(useUserSettings, { wrapper: UserSettingsProvider });
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    expect(view.result.current.settings.default_landing_page).toBe('/dashboard');
  });
  it('does not mark completion when saving fails', async () => {
    mocks.write.mockResolvedValue({ error: { message: 'Unavailable' } });
    const view = renderHook(useUserSettings, { wrapper: UserSettingsProvider });
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    await act(async () => { expect(await view.result.current.saveSettings({ onboarding_completed: true })).toBe(false); });
    expect(view.result.current.settings.onboarding_completed).toBe(false);
  });
  it('ignores a previous account response after switching users', async () => {
    let finishOld: (value: unknown) => void = () => {};
    mocks.read.mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }));
    const view = renderHook(useUserSettings, { wrapper: UserSettingsProvider });
    mocks.user = { id: 'staff-b' };
    view.rerender();
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    await act(async () => { finishOld({ data: { onboarding_completed: true }, error: null }); });
    expect(view.result.current.settings.onboarding_completed).toBe(false);
  });
});