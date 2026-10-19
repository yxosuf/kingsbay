import { createContext, useContext, ReactNode } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { guestPortalPath } from '@/lib/guestPortal';

interface PortalContext {
  organization: { id: string; name: string; slug: string };
  guestId: string | null;
  path: (destination?: string) => string;
}
const Context = createContext<PortalContext | null>(null);

export function GuestPortalProvider({ children }: { children: ReactNode }) {
  const { slug = 'kings-bay' } = useParams();
  const { user, role, loading } = useAuth();
  const portal = useQuery({
    queryKey: ['guest-portal', slug],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('resolve_guest_portal', { p_slug: slug });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const guest = useQuery({
    queryKey: ['portal-guest', portal.data?.id, user?.id],
    enabled: !!portal.data && !!user && !role && !loading,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('join_guest_portal', { p_slug: slug });
      if (error) throw error;
      return data;
    },
    staleTime: Infinity,
  });
  if (portal.isLoading || loading || (!!user && !role && guest.isLoading)) {
    return <div className="min-h-screen grid place-items-center bg-background"><p className="text-muted-foreground">Loading…</p></div>;
  }
  if (role) return <Navigate to="/" replace />;
  if (!portal.data || portal.error || guest.error) {
    return <div className="min-h-screen grid place-items-center bg-background p-6"><div className="text-center space-y-4"><h1 className="text-xl font-semibold">Guest portal unavailable</h1><Button variant="outline" onClick={() => { portal.refetch(); guest.refetch(); }}>Try again</Button></div></div>;
  }
  return <Context.Provider value={{ organization: portal.data, guestId: guest.data ?? null, path: (destination) => guestPortalPath(slug, destination) }}><div key={`${portal.data.id}:${user?.id ?? 'public'}`}>{children}</div></Context.Provider>;
}

export function useGuestPortal() {
  const value = useContext(Context);
  if (!value) throw new Error('Guest portal context required');
  return value;
}