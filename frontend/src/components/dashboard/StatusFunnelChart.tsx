// StatusFunnelChart — leads per sales stage, Stranger → Signed (spec §10).
// Uses Recharts BarChart with custom colors per status.
// Responsive via ResponsiveContainer. Shows empty state if no data.

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { FunnelStage, KeyCount } from '@/types/dashboard';
import { TOOLTIP_STYLE, CHART_HOVER_FILL, STATUS_COLOR } from './chartTokens';

/*
  Over all time the stages are cumulative — a signed lead was contacted and
  interested on the way, so each bar is at most as tall as the one before.
  Inside a period they are separate events (added, first contact, became
  interested, signed) and need not fall.
*/
const STAGE_META: Record<FunnelStage, { label: string; periodLabel: string; color: string }> = {
  LEADS:      { label: 'All leads',  periodLabel: 'Added',          color: STATUS_COLOR.LEADS! },
  CONTACTED:  { label: 'Contacted',  periodLabel: 'First contact',  color: STATUS_COLOR.CONTACTED! },
  INTERESTED: { label: 'Interested', periodLabel: 'Interested',     color: STATUS_COLOR.INTERESTED! },
  SIGNED:     { label: 'Signed',     periodLabel: 'Signed',         color: STATUS_COLOR.SIGNED! },
};

const STAGE_ORDER: FunnelStage[] = ['LEADS', 'CONTACTED', 'INTERESTED', 'SIGNED'];

interface StatusFunnelChartProps {
  data?: KeyCount<FunnelStage>[];
  isLoading: boolean;
  /*
    Whether the page is narrowed to a period. The bars then count what
    happened in it rather than where everyone stands, which means they no
    longer nest — an EP approved yesterday was contacted weeks ago — so the
    chart has to stop calling itself a funnel and stop quoting shares.
  */
  isPeriod?: boolean;
}

export function StatusFunnelChart({ data, isLoading, isPeriod = false }: StatusFunnelChartProps) {
  if (isLoading) {
    return (
      <Card className="border">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-55 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  // Sort by pipeline order and fill in zero for missing stages
  const chartData = STAGE_ORDER.map((status) => {
    const found = data?.find((d) => d.key === status);
    return {
      status,
      label: isPeriod ? STAGE_META[status].periodLabel : STAGE_META[status].label,
      count: found?.count ?? 0,
      color: STAGE_META[status].color,
    };
  });

  const isEmpty = chartData.every((d) => d.count === 0);

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">
          {isPeriod ? 'Activity in this period' : 'Sales Funnel'}
        </CardTitle>
        <p className="text-[11px] text-muted-foreground">
          {isPeriod
            ? 'What happened in this period — counts of events, so they need not fall'
            : 'How far the leads got — each stage includes everyone past it'}
        </p>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <EmptyState message="No leads yet. The funnel appears once leads are added." />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={chartData}
              margin={{ top: 4, right: 8, left: -20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: CHART_HOVER_FILL }}
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, item) => {
                  const n = Number(value ?? 0);
                  // In period mode the bars are separate events, so a share
                  // of the first one would not mean anything.
                  if (isPeriod) return [`${n}`, 'Leads'];
                  const total = chartData[0]?.count ?? 0;
                  const share = total > 0 ? Math.round((n / total) * 100) : 0;
                  const stage = (item?.payload as { status?: string } | undefined)?.status;
                  // The first bar is the whole set; a share of itself says nothing.
                  return [stage === 'LEADS' ? `${n}` : `${n} (${share}% of all leads)`, 'Leads'];
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-55 text-center gap-3">
      <BarChart3 size={36} className="text-muted-foreground/40" strokeWidth={1.5} />
      <p className="text-sm text-muted-foreground max-w-60">{message}</p>
    </div>
  );
}
