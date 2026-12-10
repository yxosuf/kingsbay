import { useEffect } from 'react';
import { useAiSuggestions } from '@/hooks/useAiSuggestions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, ShoppingBag, BedDouble, Lightbulb, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiSuggestionsPanelProps {
  type: 'room_allocation' | 'occupancy_forecast' | 'cross_sell';
  context: Record<string, any>;
  className?: string;
}

const ICONS: Record<string, typeof Sparkles> = {
  room: BedDouble,
  upgrade: TrendingUp,
  forecast: TrendingUp,
  upsell: ShoppingBag,
  service: ShoppingBag,
};

const PANEL_TITLES: Record<AiSuggestionsPanelProps['type'], string> = {
  room_allocation: 'AI Room Allocation',
  occupancy_forecast: 'AI Occupancy & Pricing',
  cross_sell: 'AI Guest Upsells',
};

const DEFAULT_TIPS: Record<AiSuggestionsPanelProps['type'], { name: string; reason: string }[]> = {
  room_allocation: [
    { name: 'Balance your room assignments', reason: 'Spread arrivals across room types so housekeeping has fewer turn-downs per floor each day.' },
    { name: 'Hold a late check-out room', reason: 'Keep one flexible room unassigned for early arrivals or guest requests.' },
  ],
  occupancy_forecast: [
    { name: 'Watch your booking pace', reason: 'If bookings slow for the next 2 weeks, consider a short promotion or reaching out to repeat guests.' },
    { name: 'Protect high-demand dates', reason: 'When occupancy passes 80%, raise rates for new bookings on those nights.' },
  ],
  cross_sell: [
    { name: 'Offer airport pickup or breakfast', reason: 'Guests booking direct often add extras when offered at booking time rather than at check-in.' },
    { name: 'Promote late check-out', reason: 'A small fee for late check-out is an easy upsell for departing guests with evening flights.' },
  ],
};

export function AiSuggestionsPanel({ type, context, className }: AiSuggestionsPanelProps) {
  const { suggestions, loading, source, fetchSuggestions } = useAiSuggestions();

  useEffect(() => {
    if (Object.keys(context).length > 0) {
      fetchSuggestions(type, context);
    }
  }, [type, JSON.stringify(context)]);

  if (loading) {
    return (
      <Card className={cn('border-primary/20', className)}>
        <CardContent className="py-4 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Getting suggestions...</span>
        </CardContent>
      </Card>
    );
  }

  const tips = suggestions.length
    ? suggestions
    : DEFAULT_TIPS[type].map((t, i) => ({ type: `tip_${i}`, ...t }));

  return (
    <Card className={cn('border-primary/20 bg-primary/5', className)}>
      <CardHeader className="pb-2 pt-3 px-4">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          {PANEL_TITLES[type]}
          {suggestions.length > 0 && source === 'ai' && (
            <Badge variant="outline" className="text-[10px] ml-auto">AI</Badge>
          )}
          {(!suggestions.length || source === 'rules') && (
            <Badge variant="outline" className="text-[10px] ml-auto">Smart Rules</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 space-y-2">
        {tips.map((s, i) => {
          const Icon = ICONS[s.type] || Lightbulb;
          return (
            <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-background/80">
              <Icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                {s.name && <p className="text-sm font-medium">{s.name}</p>}
                {s.room_number && <p className="text-sm font-medium">Room {s.room_number}</p>}
                {s.reason && <p className="text-xs text-muted-foreground">{s.reason}</p>}
                {s.recommendation && <p className="text-xs text-muted-foreground">{s.recommendation}</p>}
                {s.price != null && (
                  <p className="text-xs font-medium text-primary mt-0.5">
                    LKR {Number(s.price).toLocaleString()}
                  </p>
                )}
                {s.extra_cost != null && (
                  <p className="text-xs font-medium text-success mt-0.5">
                    +LKR {Number(s.extra_cost).toLocaleString()} upgrade
                  </p>
                )}
                {s.predicted_occupancy != null && (
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={s.risk === 'high' ? 'destructive' : s.risk === 'medium' ? 'warning' : 'success'} className="text-[10px]">
                      {s.risk} demand
                    </Badge>
                    <span className="text-xs">{s.predicted_occupancy}% predicted</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
