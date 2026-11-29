/*
  The department's EXPA figures (spec §11): five stat cards (applicants,
  approvals, realisations, and how many countries and LCs the applicants
  come from), then where they come from (home MC, home LC) and, for IGT,
  which backgrounds the opportunities asked for. Each breakdown counts
  either the applicants or the approvals.
*/

import { useState } from 'react';
import { Award, Building2, CheckCircle, Globe2, GraduationCap, Inbox, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DimensionBreakdownChart } from './DimensionBreakdownChart';
import type { ExpaStats, KeyCount } from '@/types/dashboard';

interface ExpaSectionProps {
  expa?: ExpaStats | null;
  isLoading: boolean;
  isPeriod: boolean;
  showBackgrounds: boolean;
}

type Basis = 'applicants' | 'approvals';

const rows = (list?: KeyCount[]) => (list ?? []).map((r) => ({ label: r.key, count: r.count }));

// The small select in a breakdown's title row.
function BasisSelect({ value, onChange }: { value: Basis; onChange: (v: Basis) => void }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as Basis)}>
      <SelectTrigger className="h-8 w-32 rounded-lg border-0 bg-muted text-xs" aria-label="Count">
        <SelectValue>{(v) => (v === 'approvals' ? 'Approvals' : 'Applicants')}</SelectValue>
      </SelectTrigger>
      <SelectContent className="text-xs">
        <SelectItem value="applicants" label="Applicants">Applicants</SelectItem>
        <SelectItem value="approvals" label="Approvals">Approvals</SelectItem>
      </SelectContent>
    </Select>
  );
}

function Breakdown({
  title,
  icon,
  applicants,
  approvals,
  noun,
  expa,
  isLoading,
  isPeriod,
}: {
  title: string;
  icon: React.ElementType;
  applicants?: KeyCount[];
  approvals?: KeyCount[];
  // "countries", "LCs", "backgrounds"
  noun: string;
  expa?: ExpaStats | null;
  isLoading: boolean;
  isPeriod: boolean;
}) {
  const [basis, setBasis] = useState<Basis>('applicants');
  const list = basis === 'approvals' ? approvals : applicants;
  const total = basis === 'approvals' ? (expa?.approvals ?? 0) : (expa?.applicants ?? 0);
  const who = basis === 'approvals' ? 'approvals' : 'applicants';
  return (
    <DimensionBreakdownChart
      title={title}
      icon={icon}
      data={rows(list)}
      isLoading={isLoading}
      action={<BasisSelect value={basis} onChange={setBasis} />}
      subtitle={`${list?.length ?? 0} ${noun} across ${total} ${who}`}
      emptyMessage={isPeriod ? `No ${who} in this period.` : `No ${who} yet.`}
    />
  );
}

export function ExpaSection({ expa, isLoading, isPeriod, showBackgrounds }: ExpaSectionProps) {
  if (!isLoading && !expa) return null;

  const tiles = [
    { label: isPeriod ? 'Applied in period' : 'Applicants', value: expa?.applicants ?? 0, icon: Inbox, tint: 'text-chart-violet bg-chart-violet/10' },
    { label: isPeriod ? 'Approved in period' : 'Approvals', value: expa?.approvals ?? 0, icon: CheckCircle, tint: 'text-chart-amber bg-chart-amber/10' },
    { label: isPeriod ? 'Realised in period' : 'Realisations', value: expa?.realizations ?? 0, icon: Award, tint: 'text-chart-teal bg-chart-teal/10' },
    { label: 'Countries', value: expa?.countries ?? 0, icon: Globe2, tint: 'text-chart-blue bg-chart-blue/10' },
    { label: 'LCs', value: expa?.lcs ?? 0, icon: MapPin, tint: 'text-muted-foreground bg-muted' },
  ];
  const shared = { expa, isLoading, isPeriod };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Card key={t.label} className="border">
              <CardContent className="p-5 flex items-center gap-4">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.tint}`}>
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : <p className="text-3xl font-bold tabular-nums">{t.value}</p>}
                  <p className="text-xs font-medium text-muted-foreground">{t.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Breakdown title="Home MC" icon={Globe2} applicants={expa?.homeMcs} approvals={expa?.approvedHomeMcs} noun="countries" {...shared} />
        <Breakdown title="Home LC" icon={Building2} applicants={expa?.homeLcs} approvals={expa?.approvedHomeLcs} noun="LCs" {...shared} />
      </div>

      {showBackgrounds && (
        <Breakdown
          title="Backgrounds"
          icon={GraduationCap}
          applicants={expa?.backgrounds}
          approvals={expa?.approvedBackgrounds}
          noun="backgrounds"
          {...shared}
        />
      )}
    </section>
  );
}
