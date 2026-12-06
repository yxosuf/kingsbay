import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OAuthConsent from '@/pages/OAuthConsent';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), details: vi.fn(), approve: vi.fn(), deny: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: {
  getSession: mocks.getSession,
  oauth: { getAuthorizationDetails: mocks.details, approveAuthorization: mocks.approve, denyAuthorization: mocks.deny },
} } }));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({ data: { session: { user: { email: 'staff@example.test' } } }, error: null });
  mocks.details.mockResolvedValue({ data: { client: { name: 'Test assistant' }, scope: 'openid email' }, error: null });
});
function openConsent() {
  return render(<MemoryRouter initialEntries={['/.lovable/oauth/consent?authorization_id=request-123']}><OAuthConsent /></MemoryRouter>);
}
describe('Consent actions', () => {
  it.each([true, false])('uses the provider decision method for approve=%s', async approve => {
    const action = approve ? mocks.approve : mocks.deny;
    action.mockResolvedValue({ data: null, error: { message: 'Temporary failure' } });
    const view = openConsent();
    await waitFor(() => expect(view.container.querySelectorAll('button')).toHaveLength(2));
    await act(async () => { view.container.querySelectorAll('button')[approve ? 0 : 1].click(); });
    expect(action).toHaveBeenCalledWith('request-123');
    expect(approve ? mocks.deny : mocks.approve).not.toHaveBeenCalled();
    // A failed action remains retryable, rather than being reported as approved.
    expect(view.container.querySelectorAll<HTMLButtonElement>('button')[0].disabled).toBe(false);
  });
  it('does not request authorization details without a session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    openConsent();
    await waitFor(() => expect(mocks.getSession).toHaveBeenCalled());
    expect(mocks.details).not.toHaveBeenCalled();
  });
});