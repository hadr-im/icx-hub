import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { LeadStats } from '@/types/dashboard';

interface RateStat {
  label: string;
  description: string;
  rate: number;
  color: string; 
}

type Rates = LeadStats['rates'];

/*
  Over all time these follow the leads down the funnel; in a period they
  compare events that happened in it, so they are worded as comparisons and
  can pass 100%. Colours match the funnel's bars.
*/
function buildRates(rates: Rates, isPeriod: boolean): RateStat[] {
  return [
    {
      label: 'Contact Rate',
      description: isPeriod ? 'first contacts, against leads added in this period' : 'of leads were contacted',
      rate: rates.contactedRate,
      color: 'bg-chart-blue',
    },
    {
      label: 'Interest Rate',
      description: isPeriod ? 'became interested, against first contacts' : 'of contacted leads became interested',
      rate: rates.interestedRate,
      color: 'bg-chart-violet',
    },
    {
      label: 'Signing Rate',
      description: isPeriod ? 'signed, against those that became interested' : 'of interested leads signed',
      rate: rates.signedRate,
      color: 'bg-chart-emerald',
    },
  ];
}

interface ConversionRatesProps {
  rates?: Rates;
  isLoading: boolean;
  // True when the reader has narrowed the page to a period.
  isPeriod?: boolean;
}

export function ConversionRates({ rates, isLoading, isPeriod = false }: ConversionRatesProps) {
  if (isLoading) {
    return (
      <Card className="border">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="space-y-5 pt-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-8" />
              </div>
              <Skeleton className="h-2.5 w-full rounded-full" />
              <Skeleton className="h-3 w-44" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const stats = buildRates(
    rates ?? { contactedRate: 0, interestedRate: 0, signedRate: 0 },
    isPeriod,
  );

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Conversion Rates</CardTitle>
        {isPeriod && (
          <p className="text-[11px] text-muted-foreground">
            Comparing what happened in this period, so these can pass 100%
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-5 pt-2">
        {stats.map((stat) => (
          <div key={stat.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{stat.label}</span>
              <span className="font-bold tabular-nums text-foreground">
                {stat.rate.toFixed(1)}%
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${stat.color}`}
                style={{ width: `${Math.min(stat.rate, 100)}%` }}
              />
            </div>

            <p className="text-[11px] text-muted-foreground">{stat.description}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
