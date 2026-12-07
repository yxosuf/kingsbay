import { useCallback, useState } from 'react';

type PanelItem = { id: string; is_read: boolean };

export function notificationPanelKey(userId: string, propertyScope: string) {
  return `palma:notification-panel:${userId}:${propertyScope}`;
}

function readDismissed(key: string | null): string[] {
  if (!key) return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

// Only IDs are kept on this device; notification history is never mutated.
export function useNotificationPanel(userId: string | undefined, propertyScope: string) {
  const key = userId ? notificationPanelKey(userId, propertyScope) : null;
  const [stored, setStored] = useState<{ key: string | null; ids: string[] }>(() => ({ key, ids: readDismissed(key) }));
  const ids = stored.key === key ? stored.ids : readDismissed(key);
  const dismissed = new Set(ids);

  const dismissRead = useCallback((items: PanelItem[]) => {
    if (!key) return;
    const next = [...new Set([...readDismissed(key), ...items.filter(item => item.is_read).map(item => item.id)])].slice(-500);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session-only fallback when storage is unavailable. */ }
    setStored({ key, ids: next });
  }, [key]);

  return {
    panelItems: <T extends PanelItem>(items: T[]): T[] => items.filter(item => !item.is_read || !dismissed.has(item.id)),
    dismissRead,
  };
}