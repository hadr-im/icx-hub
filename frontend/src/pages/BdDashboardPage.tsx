// BdDashboardPage: Business Development's view (spec §10) — the validation
// queue, what was validated (per department, per BD member), and how the
// validated leads are doing: status and closing breakdowns.
// For BD, the LCP and the Admin.

import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, Building2, CheckCheck, Hourglass, PenLine, Trophy, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DateRangePresetFilter } from '@/components/dashboard/DateRangePresetFilter';
import { BarListCard } from '@/components/dashboard/BarListCard';
import { ClosingBreakdownChart, StatusBreakdownChart } from '@/components/dashboard/LeadBreakdowns';
import { useBdDashboard } from '@/hooks/useDashboards';
import { usePeriod } from '@/hooks/usePeriod';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import { cn } from '@/lib/utils';

type Scope = 'all' | 'igv' | 'igt';

export default function BdDashboardPage() {
  const { user } = useAuth();
  const own = codeFromDepartmentId(user?.departmentId);
  if (own !== 'BD' && !canSwitchDepartment(user?.role)) return <Navigate to="/" replace />;
  return <BdDashboard />;
}

function BdDashboard() {
  const { period, setPeriod, window, isPeriod } = usePeriod();
  const [scope, setScope] = useState<Scope>('all');
  const { data, isLoading, isFetching, isError } = useBdDashboard(window, scope === 'all' ? undefined : scope);

  const v = data?.validation;
  const waiting = (code: 'IGV' | 'IGT') => v?.waiting.find((w) => w.key === code)?.count ?? 0;
  const s = data?.stats.summary;

  const tiles = [
    ...(scope !== 'igt' ? [{ label: 'Waiting · IGV', value: waiting('IGV'), icon: Hourglass, tint: 'text-gv bg-gv/10', note: 'now' }] : []),
    ...(scope !== 'igv' ? [{ label: 'Waiting · IGT', value: waiting('IGT'), icon: Hourglass, tint: 'text-gta bg-gta/10', note: 'now' }] : []),
    { label: isPeriod ? 'Validated in period' : 'Validated', value: v?.validated ?? 0, icon: CheckCheck, tint: 'text-bd bg-bd/10' },
    { label: 'Signed', value: s?.signed ?? 0, icon: PenLine, tint: 'text-chart-emerald bg-chart-emerald/10' },
    { label: 'Closed won', value: s?.closedWon ?? 0, icon: Trophy, tint: 'text-chart-amber bg-chart-amber/10', note: `${s?.openings ?? 0} openings` },
  ];

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="BD Dashboard"
        subtitle="Leads awaiting validation, and how the validated ones move"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Department">
              {(['all', 'igv', 'igt'] as Scope[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={scope === k}
                  onClick={() => setScope(k)}
                  className={cn(
                    'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                    scope === k ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {k === 'all' ? 'Both' : k.toUpperCase()}
                </button>
              ))}
            </div>
            <DateRangePresetFilter
              value={period}
              onChange={setPeriod}
              isRefreshing={isFetching && !isLoading}
              className="h-9 w-44 rounded-lg border border-border bg-card text-xs font-medium"
            />
          </div>
        }
      />

      <div className="flex-1 overflow-auto px-4 md:px-6 py-6 space-y-6">
        {isError && (
          <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle size={16} className="shrink-0" />
            <span>Failed to load dashboard data. Please refresh the page.</span>
          </div>
        )}

        <div className={cn('grid grid-cols-1 sm:grid-cols-2 gap-4', tiles.length === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4')}>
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
                    {t.note && <p className="text-[11px] text-muted-foreground/70">{t.note}</p>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <BarListCard
            title="Validated per department"
            icon={Building2}
            subtitle={isPeriod ? 'Validations made in this period' : 'Leads validated so far'}
            isLoading={isLoading}
            rows={v?.byDepartment.map((d) => ({
              key: d.key,
              label: DEPARTMENT_BRAND[d.key].label,
              value: d.count,
              color: DEPARTMENT_BRAND[d.key].color,
            }))}
            emptyMessage={isPeriod ? 'Nothing validated in this period.' : 'Nothing validated yet.'}
          />
          <BarListCard
            title="Validated per member"
            icon={UserCheck}
            subtitle="Who validated them: BD, the VPs, the LCP"
            isLoading={isLoading}
            rows={v?.byValidator.map((m) => ({ key: m.validatorId, label: m.fullName, value: m.count, color: 'var(--bd)' }))}
            emptyMessage={isPeriod ? 'Nothing validated in this period.' : 'Nothing validated yet.'}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <StatusBreakdownChart stats={data?.stats} isLoading={isLoading} isPeriod={isPeriod} />
          <ClosingBreakdownChart stats={data?.stats} isLoading={isLoading} isPeriod={isPeriod} />
        </div>
      </div>
    </div>
  );
}
