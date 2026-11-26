/*
  The body every lead dashboard shares (My, Team, Global): headline tiles,
  funnel beside conversion rates, virtual sales, status beside closings,
  then where the leads are — by field and by address. Global puts its
  leaderboard in through `children`, after the funnel.
*/

import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { SummaryCards } from './SummaryCards';
import { StatusFunnelChart } from './StatusFunnelChart';
import { ConversionRates } from './ConversionRates';
import { VirtualSalesCard } from './VirtualSalesCard';
import {
  AddressBreakdownChart,
  ClosingBreakdownChart,
  FieldBreakdownChart,
  StatusBreakdownChart,
} from './LeadBreakdowns';
import type { LeadStats } from '@/types/dashboard';

interface LeadStatsViewProps {
  stats?: LeadStats;
  isLoading: boolean;
  isError: boolean;
  isPeriod: boolean;
  children?: ReactNode;
}

export function LeadStatsView({ stats, isLoading, isError, isPeriod, children }: LeadStatsViewProps) {
  const props = { stats, isLoading, isPeriod };
  return (
    <div className="flex-1 overflow-auto px-4 md:px-6 py-6 space-y-6">
      {isError && (
        <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle size={16} className="shrink-0" />
          <span>Failed to load dashboard data. Please refresh the page.</span>
        </div>
      )}

      <SummaryCards summary={stats?.summary} isLoading={isLoading} isPeriod={isPeriod} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatusFunnelChart data={stats?.funnel} isLoading={isLoading} isPeriod={isPeriod} />
        <ConversionRates rates={stats?.rates} isLoading={isLoading} isPeriod={isPeriod} />
      </div>

      {children}

      {/* Bars on their own row; the rings pair up, so cards in a row match in height. */}
      <VirtualSalesCard data={stats?.virtualSales} isLoading={isLoading} isPeriod={isPeriod} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <StatusBreakdownChart {...props} />
        <ClosingBreakdownChart {...props} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <FieldBreakdownChart {...props} />
        <AddressBreakdownChart {...props} />
      </div>
    </div>
  );
}
