/*
  Virtual sales: how leads were first reached (spec §10). The conversion-rate
  card's shape — a label, a figure and a bar — with the bars scaled to the
  largest of the three, since they are counts to compare, not shares.
*/

import { Mail, PhoneCall, Share2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { LeadStats } from '@/types/dashboard';

interface VirtualSalesCardProps {
  data?: LeadStats['virtualSales'];
  isLoading: boolean;
  isPeriod: boolean;
}

export function VirtualSalesCard({ data, isLoading, isPeriod }: VirtualSalesCardProps) {
  if (isLoading || !data) {
    return (
      <Card className="border">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="space-y-5 pt-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const rows = [
    { label: 'Cold calls', value: data.coldCall, icon: PhoneCall, color: 'bg-chart-blue' },
    { label: 'Cold emails', value: data.coldEmail, icon: Mail, color: 'bg-chart-violet' },
    { label: 'Contacted via LinkedIn', value: data.linkedin, icon: Share2, color: 'bg-chart-teal' },
  ];
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Virtual Sales</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          {isPeriod ? 'Leads reached each way in this period' : 'Leads reached each way'}
        </p>
      </CardHeader>
      <CardContent className="space-y-5 pt-2">
        {rows.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Icon size={13} className="text-muted-foreground" /> {r.label}
                </span>
                <span className="font-bold tabular-nums text-foreground">{r.value}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${r.color}`}
                  style={{ width: `${(r.value / max) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
