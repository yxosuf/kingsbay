import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Building2, CalendarCheck, SprayCan, Globe, Banknote, Bot,
  ArrowRight, Check, Sparkles, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const HERO_IMG = 'https://images.pexels.com/photos/6130051/pexels-photo-6130051.jpeg?auto=compress&cs=tinysrgb&w=1600';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Front Desk, Simplified',
    description: 'Arrivals and departures at a glance, one-tap check-in and check-out, room moves, walk-ins and speed mode for busy days.',
  },
  {
    icon: Globe,
    title: 'Dual-Shield OTA Sync',
    description: 'Bookings from Airbnb, Booking.com and Agoda flow in by email and two-way calendar feeds — with a review queue that catches conflicts before they cost you.',
  },
  {
    icon: SprayCan,
    title: 'Housekeeping with Proof',
    description: 'Checklists with photo evidence, maintenance alerts and stock deduction. Your villa is guest-ready every single time.',
  },
  {
    icon: Building2,
    title: 'Your Own Branded Portal',
    description: 'A white-label booking site and guest portal under your name — reservations, QR self check-in, passports and digital signatures.',
  },
  {
    icon: Banknote,
    title: 'LKR & USD Finance Engine',
    description: 'Double-entry ledger, surcharges, bank fees and reports in rupees with live USD conversion. Built for Sri Lankan hospitality.',
  },
  {
    icon: Bot,
    title: 'AI Co-Pilot (Pro+)',
    description: 'A morning briefing at 8 AM, pricing suggestions, pre-arrival concierge emails and urgent alerts — your autonomous operations partner.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    price: 29,
    tagline: 'Everything a boutique property needs to run',
    features: ['Unlimited rooms & properties', 'Bookings & availability calendar', 'Front desk & housekeeping', 'iCal sync (import & export)', 'Financial reports (LKR / USD)'],
  },
  {
    name: 'Pro',
    price: 69,
    tagline: 'Automated OTA bookings with a safety shield',
    features: ['Everything in Starter', 'Instant OTA email ingestion', 'Needs-Review queue for conflicts', 'White-label guest portal', 'Passport collection & e-sign'],
    highlighted: true,
  },
  {
    name: 'Pro+',
    price: 129,
    tagline: 'An autonomous co-pilot for your villa',
    features: ['Everything in Pro', '8 AM executive briefing', 'Guest lifecycle emails', 'Level-3 urgent Telegram alerts', 'AI pricing suggestions'],
  },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const go = (path: string) => navigate(path);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 mx-4 mt-3 rounded-2xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">P</span>
            <span className="font-semibold text-foreground">Palma PMS</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Button size="sm" onClick={() => go('/dashboard')}>
                Open Dashboard <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => go('/auth')}>Sign In</Button>
                <Button size="sm" onClick={() => go('/auth')}>
                  Start Free Trial <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <Badge variant="outline" className="mb-4 border-primary/30 text-primary bg-primary/5">
                <Sparkles className="h-3 w-3 mr-1" /> 14-day free trial · No card required
              </Badge>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.15]">
                The Modern Operating System for Boutique Hotels &amp; Luxury Villas
              </h1>
              <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
                Front desk, housekeeping, channel sync and finance — in one calm dashboard.
                Built for independent villa owners and hotel companies who want rooms filled
                and guests welcomed, not spreadsheets.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button size="lg" onClick={() => go(user ? '/dashboard' : '/auth')}>
                  {user ? 'Open Dashboard' : 'Start 14-Day Free Trial'} <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                {!user && (
                  <Button size="lg" variant="outline" onClick={() => go('/auth')}>
                    Sign In
                  </Button>
                )}
              </div>
              <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                Company-isolated data · Server-side security · No raw card data ever stored
              </p>
            </div>
            <div className="relative">
              <div className="rounded-3xl overflow-hidden border border-border/60 shadow-lg">
                <img
                  src={HERO_IMG}
                  alt="Luxury boutique villa resort with pool"
                  className="w-full h-72 sm:h-96 object-cover"
                  loading="eager"
                />
              </div>
              <div className="absolute -bottom-4 left-6 right-6 sm:left-10 sm:right-auto rounded-2xl border border-border/50 bg-card/90 backdrop-blur-md px-5 py-4 shadow-md">
                <p className="text-sm font-medium text-foreground">Built for Sri Lanka &amp; beyond</p>
                <p className="text-xs text-muted-foreground mt-0.5">Rupee-first finance · USD on the fly · Asia/Colombo time</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Every part of your operation, one system
            </h2>
            <p className="mt-3 text-muted-foreground">
              Replace the patchwork of spreadsheets, WhatsApp threads and notebooks with a single source of truth.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {FEATURES.map((f) => (
              <Card key={f.title} className="border-border/60 hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <f.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Simple pricing, per company
            </h2>
            <p className="mt-3 text-muted-foreground">
              One flat monthly price. Unlimited rooms, unlimited properties — never charged per room or bed.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {PLANS.map((p) => (
              <Card
                key={p.name}
                className={
                  p.highlighted
                    ? 'border-primary shadow-lg relative bg-primary/5'
                    : 'border-border/60 relative'
                }
              >
                {p.highlighted && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">Most Popular</Badge>
                )}
                <CardContent className="p-6 flex flex-col h-full">
                  <h3 className="font-semibold text-foreground">{p.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{p.tagline}</p>
                  <p className="mt-4">
                    <span className="text-4xl font-bold text-foreground">${p.price}</span>
                    <span className="text-sm text-muted-foreground"> / month</span>
                  </p>
                  <ul className="mt-6 space-y-2.5 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <span className="text-foreground/90">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="mt-6 w-full"
                    variant={p.highlighted ? 'default' : 'outline'}
                    onClick={() => go('/auth')}
                  >
                    Start 14-Day Free Trial
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">P</span>
            <span className="text-sm font-medium text-foreground">Palma PMS</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Palma PMS. Property management for villas, boutique hotels &amp; resorts.
          </p>
        </div>
      </footer>
    </div>
  );
}
