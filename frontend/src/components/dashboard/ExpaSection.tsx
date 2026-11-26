/*
  The department's EXPA figures (spec §11): applicants, approvals and
  realisations, then where the applicants come from (home MC, home LC) and,
  for IGT, which backgrounds the opportunities asked for.
*/

import { Award, Building2, CheckCircle, Globe2, GraduationCap, Inbox } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DimensionBreakdownChart } from './DimensionBreakdownChart';
import type { ExpaStats } from '@/types/dashboard';

interface ExpaSectionProps {
  expa?: ExpaStats | null;
  isLoading: boolean;
  isPeriod: boolean;
  showBackgrounds: boolean;
}

const rows = (list?: { key: string; count: number }[]) => (list ?? []).map((r) => ({ label: r.key, count: r.count }));

export function ExpaSection({ expa, isLoading, isPeriod, showBackgrounds }: ExpaSectionProps) {
  if (!isLoading && !expa) return null;

  const tiles = [
    { label: isPeriod ? 'Applied in period' : 'Applicants', value: expa?.applicants ?? 0, icon: Inbox, tint: 'text-chart-violet bg-chart-violet/10' },
    { label: isPeriod ? 'Approved in period' : 'Approvals', value: expa?.approvals ?? 0, icon: CheckCircle, tint: 'text-chart-amber bg-chart-amber/10' },
    { label: isPeriod ? 'Realised in period' : 'Realisations', value: expa?.realizations ?? 0, icon: Award, tint: 'text-chart-teal bg-chart-teal/10' },
  ];

  return (
    <section className="space-y-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">EXPA</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Card key={t.label} className="border">
              <CardContent className="p-5 flex items-center gap-4">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.tint}`}>
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <div>
                  {isLoading ? <Skeleton className="h-8 w-12" /> : <p className="text-3xl font-bold tabular-nums">{t.value}</p>}
                  <p className="text-xs font-medium text-muted-foreground">{t.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <DimensionBreakdownChart
          title="Home MC"
          icon={Globe2}
          data={rows(expa?.homeMcs)}
          subtitle={`${expa?.homeMcs.length ?? 0} countries across ${expa?.applicants ?? 0} applicants`}
          isLoading={isLoading}
          emptyMessage={isPeriod ? 'No applicants in this period.' : 'No applicants yet.'}
        />
        <DimensionBreakdownChart
          title="Home LC"
          icon={Building2}
          data={rows(expa?.homeLcs)}
          subtitle={`${expa?.homeLcs.length ?? 0} LCs across ${expa?.applicants ?? 0} applicants`}
          isLoading={isLoading}
          emptyMessage={isPeriod ? 'No applicants in this period.' : 'No applicants yet.'}
        />
      </div>

      {showBackgrounds && (
        <DimensionBreakdownChart
          title="Backgrounds"
          icon={GraduationCap}
          data={rows(expa?.backgrounds)}
          isLoading={isLoading}
          subtitle="What the opportunities applied to ask for"
          emptyMessage={isPeriod ? 'No applicants in this period.' : 'No applicants yet.'}
        />
      )}
    </section>
  );
}
