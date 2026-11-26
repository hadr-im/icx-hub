import { Briefcase, CalendarDays, Hourglass, PhoneCall, Trophy, PenLine } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DashboardSummary } from '@/types/dashboard';

interface Stat {
  label: string;
  value: number;
  icon: React.ElementType;
  tint: string;
  note?: string;
}

/*
  The headline figures (spec §10). Tints follow the status palette in
  chartTokens, so the Signed tile is the green of the Signed bar.
*/
function buildStats(s: DashboardSummary, isPeriod: boolean): Stat[] {
  return [
    { label: isPeriod ? 'Leads added' : 'Leads', value: s.leads, icon: Briefcase, tint: 'text-muted-foreground bg-muted' },
    { label: 'Cold calls', value: s.coldCalls, icon: PhoneCall, tint: 'text-chart-blue bg-chart-blue/10' },
    { label: 'Meetings', value: s.meetings, icon: CalendarDays, tint: 'text-chart-violet bg-chart-violet/10' },
    { label: 'Signed', value: s.signed, icon: PenLine, tint: 'text-chart-emerald bg-chart-emerald/10' },
    {
      label: 'Closed won',
      value: s.closedWon,
      icon: Trophy,
      tint: 'text-chart-amber bg-chart-amber/10',
      note: `${s.openings} opening${s.openings === 1 ? '' : 's'}`,
    },
    // A queue: always "now", whatever the period.
    { label: 'Waiting validation', value: s.waiting, icon: Hourglass, tint: 'text-chart-rose bg-chart-rose/10', note: 'now' },
  ];
}

interface SummaryCardsProps {
  summary?: DashboardSummary;
  isLoading: boolean;
  isPeriod?: boolean;
}

export function SummaryCards({ summary, isLoading, isPeriod = false }: SummaryCardsProps) {
  const cols = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6';

  if (isLoading || !summary) {
    return (
      <div className={`grid ${cols} gap-4`}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="border">
            <CardContent className="p-5 flex items-center gap-4">
              <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-3 w-20" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${cols} gap-4`}>
      {buildStats(summary, isPeriod).map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="border">
            <CardContent className="p-5 flex items-center gap-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.tint}`}>
                <Icon size={20} strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-3xl font-bold tabular-nums">{stat.value}</p>
                <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                {stat.note && <p className="text-[11px] text-muted-foreground/70">{stat.note}</p>}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
