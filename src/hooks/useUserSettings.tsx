import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';
import { applyPalette, DEFAULT_PALETTE, getStoredPalette, isPalette } from '@/lib/palettes';

export interface UserSettings {
  hidden_pages: string[];
  default_landing_page: string;
  theme: string;
  palette: string;
  favorite_settings: string[];
  onboarding_completed: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  hidden_pages: [],
  default_landing_page: '/dashboard',
  theme: 'light',
  palette: DEFAULT_PALETTE,
  favorite_settings: [],
  onboarding_completed: false,
};

interface UserSettingsContextType {
  settings: UserSettings;
  loading: boolean;
  saveSettings: (updates: Partial<UserSettings>) => Promise<boolean>;
}

const UserSettingsContext = createContext<UserSettingsContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  saveSettings: async () => false,
});

export function UserSettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setTheme } = useTheme();
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const activeUserId = useRef(user?.id);
  activeUserId.current = user?.id;

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      // Signed out: reset data-affecting settings so one account never carries
      // into the next login, but keep the last look on this device
      setSettings(DEFAULT_SETTINGS);
      setTheme(getStoredTheme());
      applyPalette(getStoredPalette());
      setLoading(false);
      setLoadedUserId(null);
      return;
    }

    setLoading(true);
    setSettings(DEFAULT_SETTINGS);

    const fetchSettings = async () => {
      const { data, error } = await supabase
        .from('user_settings')
        .select('hidden_pages, default_landing_page, theme, palette, favorite_settings, onboarding_completed')
        .eq('user_id', user.id)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        console.error('Error fetching user settings:', error);
        // Do not treat an unavailable completion flag as a new account.
        return;
      } else if (data) {
        const s: UserSettings = {
          hidden_pages: Array.isArray(data.hidden_pages) ? (data.hidden_pages as string[]) : [],
          default_landing_page: !data.default_landing_page || data.default_landing_page === '/'
            ? '/dashboard'
            : data.default_landing_page,
          theme: data.theme || 'light',
          palette: isPalette(data.palette) ? data.palette : DEFAULT_PALETTE,
          favorite_settings: Array.isArray(data.favorite_settings) ? (data.favorite_settings as string[]) : [],
          onboarding_completed: data.onboarding_completed === true,
        };
        setSettings(s);
        setTheme(s.theme);
        applyPalette(s.palette as never);
      } else {
        setSettings(DEFAULT_SETTINGS);
        setTheme('light');
        applyPalette(DEFAULT_PALETTE);
      }
      setLoading(false);
      setLoadedUserId(user.id);
    };

    fetchSettings();
    return () => { cancelled = true; };
  }, [user?.id, setTheme]);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const saveSettings = useCallback(async (updates: Partial<UserSettings>) => {
    if (!user?.id) return false;

    const merged = { ...settingsRef.current, ...updates };

    if (updates.theme) {
      setTheme(updates.theme);
    }
    if (updates.palette && isPalette(updates.palette)) {
      applyPalette(updates.palette);
    }

    const { error } = await supabase
      .from('user_settings')
      .upsert({
        user_id: user.id,
        hidden_pages: merged.hidden_pages,
        default_landing_page: merged.default_landing_page,
        theme: merged.theme,
        palette: merged.palette,
        favorite_settings: merged.favorite_settings,
        onboarding_completed: merged.onboarding_completed,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

    if (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
      return false;
    }
    if (activeUserId.current === user.id) {
      settingsRef.current = merged;
      setSettings(merged);
    }
    return true;
  }, [user?.id, setTheme]);

  return (
    <UserSettingsContext.Provider value={{ settings, loading: loading || loadedUserId !== (user?.id ?? null), saveSettings }}>
      {children}
    </UserSettingsContext.Provider>
  );
}

export function useUserSettings() {
  return useContext(UserSettingsContext);
}

function getStoredTheme(): string {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem('theme') : null;
  return v === 'dark' || v === 'light' || v === 'system' ? v : 'light';
}
