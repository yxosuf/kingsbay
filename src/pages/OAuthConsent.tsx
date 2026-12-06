import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AuthorizationDetails {
  client?: { name?: string; client_name?: string };
  redirect_uri?: string;
  scope?: string;
  scopes?: string[];
  redirect_url?: string;
  redirect_to?: string;
}
interface OAuthResult { data: AuthorizationDetails | null; error: { message: string } | null }
// Keep the beta OAuth surface typed without duplicating provider HTTP calls.
const oauth = (supabase.auth as unknown as { oauth: {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
} }).oauth;

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get('authorization_id') ?? '';
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setDetails(null); setError('');
    async function load() {
      if (!id) { setError('This connection request is missing or has expired. Start again from your assistant.'); return; }
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!active) return;
        if (sessionError) throw sessionError;
        if (!data.session) {
          const next = window.location.pathname + window.location.search + window.location.hash;
          navigate('/auth?next=' + encodeURIComponent(next), { replace: true }); return;
        }
        setEmail(data.session.user.email ?? 'Your account');
        const result = await oauth.getAuthorizationDetails(id);
        if (!active) return;
        if (result.error) throw new Error('This request could not be loaded. It may have expired; start again from your assistant.');
        const target = result.data?.redirect_url ?? result.data?.redirect_to;
        if (target && !result.data?.client) { window.location.assign(target); return; }
        if (!result.data?.client) throw new Error('This connection request is invalid.');
        setDetails(result.data);
      } catch { if (active) setError('This connection request could not be loaded. Start again from your assistant.'); }
    }
    void load();
    return () => { active = false; };
  }, [id, navigate]);

  async function decide(approve: boolean) {
    if (busy || !details) return;
    setBusy(true); setError('');
    try {
      const { data, error } = approve ? await oauth.approveAuthorization(id) : await oauth.denyAuthorization(id);
      if (error) throw error;
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) throw new Error('No return address');
      window.location.assign(target);
    } catch {
      setError(approve ? 'Connection approval failed. Please try again.' : 'Cancellation failed. Please try again.');
      setBusy(false);
    }
  }
  const client = details?.client?.name ?? details?.client?.client_name ?? 'your assistant';
  const scopes = details?.scopes ?? details?.scope?.split(' ').filter(Boolean) ?? [];
  const scopeLabels: Record<string, string> = { openid: 'Identify your account', email: 'Share your email address', profile: 'Share your basic profile' };
  return <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
    <Card className="w-full max-w-lg">
      <CardHeader><p className="text-sm text-muted-foreground">Palma PMS</p><CardTitle>{details ? `Connect ${client} to Palma PMS` : 'Connect to Palma PMS'}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {!details && !error && <p role="status">Loading connection request…</p>}
        {details && <>
          <p className="text-sm break-all">Signed in as {email}</p>
          {details.redirect_uri && <p className="text-sm text-muted-foreground break-all">Return address: {details.redirect_uri}</p>}
          <p>This lets {client} use this app as you.</p>
          <ul className="list-disc pl-5 space-y-2 text-sm">
            <li>Read your company’s accessible properties and room status.</li>
            {scopes.map(scope => <li key={scope}>{scopeLabels[scope] ?? `Additional permission requested: ${scope}`}</li>)}
          </ul>
          <p className="text-sm text-muted-foreground">Your company’s permissions still apply. Guest documents and payment details are not included.</p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => void decide(true)}>{busy ? 'Please wait…' : 'Approve connection'}</Button>
            <Button variant="outline" disabled={busy} onClick={() => void decide(false)}>Cancel connection</Button>
          </div>
        </>}
      </CardContent>
    </Card>
  </main>;
}