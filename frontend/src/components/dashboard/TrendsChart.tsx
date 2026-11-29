// TrendsChart: the EPs Tracking Tool's "Approval Trends" card, for EXPA.
// Applicants, approvals and realisations per week (per month over long
// periods), each in the colour its stat card uses.

import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { ExpaTrendPoint } from '@/types/dashboard';
import { CHART_COLORS, TOOLTIP_STYLE } from './chartTokens';

const SERIES = [
  { key: 'applicants', label: 'Applicants', color: CHART_COLORS.violet },
  { key: 'approvals', label: 'Approvals', color: CHART_COLORS.amber },
  { key: 'realizations', label: 'Realisations', color: CHART_COLORS.teal },
] as const;

const LABEL = Object.fromEntries(SERIES.map((s) => [s.key, s.label])) as Record<string, string>;

function label(p: ExpaTrendPoint): string {
  const d = new Date(`${p.date}T00:00:00Z`);
  return p.unit === 'month'
    ? d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

export function TrendsChart({ data, isLoading, isPeriod = false }: { data?: ExpaTrendPoint[]; isLoading: boolean; isPeriod?: boolean }) {
  if (isLoading) {
    return (
      <Card className="border">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  const points = (data ?? []).map((p) => ({ ...p, label: label(p) }));
  const isEmpty = points.every((p) => !p.applicants && !p.approvals && !p.realizations);

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <TrendingUp size={15} className="text-emerald-500" />
          EXPA Trends
        </CardTitle>
        {!isEmpty && (
          <p className="text-[11px] text-muted-foreground">
            {isPeriod ? `Per ${points[0]?.unit === 'month' ? 'month' : 'week'}` : 'Last 12 weeks, per week'}
          </p>
        )}
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-64 text-center gap-3">
            <TrendingUp size={36} className="text-muted-foreground/30" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground">No EXPA activity in this period.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={264}>
            <AreaChart data={points} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
              <defs>
                {SERIES.map((s) => (
                  <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={s.color} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ stroke: 'var(--color-border)', strokeDasharray: '3 3' }}
                formatter={(value, name) => [value, LABEL[String(name)] ?? name]}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                iconType="circle"
                iconSize={8}
                formatter={(value) => LABEL[value] ?? value}
              />
              {SERIES.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.key}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#grad-${s.key})`}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
