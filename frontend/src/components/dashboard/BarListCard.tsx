/*
  A ranked list of counts as labelled bars — the conversion-rate card's
  shape, for things that are counted rather than shared out: validations per
  department, per validator. Bars scale to the largest row.
*/

import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export interface BarRow {
  key: string;
  label: ReactNode;
  value: number;
  // A CSS colour; the brand blue when absent.
  color?: string;
}

interface BarListCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  rows?: BarRow[];
  isLoading: boolean;
  emptyMessage: string;
}

export function BarListCard({ title, subtitle, icon: Icon, rows, isLoading, emptyMessage }: BarListCardProps) {
  if (isLoading || !rows) {
    return (
      <Card className="border">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const max = Math.max(1, ...rows.map((r) => r.value));
  const empty = rows.every((r) => r.value === 0);

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          {Icon && <Icon size={15} className="text-muted-foreground" />}
          {title}
        </CardTitle>
        {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {empty ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          rows.map((r) => (
            <div key={r.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate font-medium text-foreground">{r.label}</span>
                <span className="shrink-0 font-bold tabular-nums text-foreground">{r.value}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${(r.value / max) * 100}%`, backgroundColor: r.color ?? 'var(--chart-blue)' }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
