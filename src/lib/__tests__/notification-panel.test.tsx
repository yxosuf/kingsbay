import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useNotificationPanel } from '@/hooks/useNotificationPanel';

const history = [{ id: 'read-1', is_read: true }, { id: 'unread-1', is_read: false }];
beforeEach(() => localStorage.clear());

describe('Notification quick panel', () => {
  it('dismisses read items only, without changing full history', () => {
    const view = renderHook(() => useNotificationPanel('owner-a', 'property-a'));
    act(() => view.result.current.dismissRead(history));
    expect(view.result.current.panelItems(history)).toEqual([history[1]]);
    expect(history).toEqual([{ id: 'read-1', is_read: true }, { id: 'unread-1', is_read: false }]);
  });
  it('keeps dismissal after refresh or remount', () => {
    const first = renderHook(() => useNotificationPanel('owner-a', 'property-a'));
    act(() => first.result.current.dismissRead(history));
    first.unmount();
    const next = renderHook(() => useNotificationPanel('owner-a', 'property-a'));
    expect(next.result.current.panelItems(history).map(item => item.id)).toEqual(['unread-1']);
  });
  it('does not transfer dismissed IDs to another account or property', () => {
    const view = renderHook(({ user, property }) => useNotificationPanel(user, property), {
      initialProps: { user: 'owner-a', property: 'property-a' },
    });
    act(() => view.result.current.dismissRead(history));
    view.rerender({ user: 'owner-b', property: 'property-a' });
    expect(view.result.current.panelItems(history)).toHaveLength(2);
    view.rerender({ user: 'owner-a', property: 'property-b' });
    expect(view.result.current.panelItems(history)).toHaveLength(2);
  });
  it('shows new unread alerts even if an old ID was dismissed', () => {
    const view = renderHook(() => useNotificationPanel('owner-a', 'property-a'));
    act(() => view.result.current.dismissRead(history));
    expect(view.result.current.panelItems([{ id: 'read-1', is_read: false }])).toHaveLength(1);
  });
});