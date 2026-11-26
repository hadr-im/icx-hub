/*
  The CRM's breakdowns, drawn by the shared ring (DimensionBreakdownChart).

  Status and closing status are closed sets, so their colours are fixed per
  value (chartTokens) rather than handed out by rank — a status that empties
  out must not repaint the others. Field and address are open-ended and
  ranked, so they take the positional palette.
*/

import { Briefcase, Flag, MapPin, PieChart as PieChartIcon } from 'lucide-react';
import { DimensionBreakdownChart } from './DimensionBreakdownChart';
import { CLOSING_COLOR, STATUS_COLOR } from './chartTokens';
import { CLOSING_STATUSES, LEAD_FIELDS, LEAD_STATUSES } from '@/lib/leadOptions';
import type { KeyCount, LeadStats } from '@/types/dashboard';

function rows<T extends string>(data: KeyCount<T>[] | undefined, labels: { value: string; label: string }[]) {
  return (data ?? [])
    .filter((d) => d.count > 0)
    .map((d) => ({ label: labels.find((l) => l.value === d.key)?.label ?? d.key, count: d.count }));
}

function colourByLabel(labels: { value: string; label: string }[], colours: Record<string, string>) {
  return (label: string) => {
    const key = labels.find((l) => l.label === label)?.value;
    return key ? colours[key] : undefined;
  };
}

interface Props {
  stats?: LeadStats;
  isLoading: boolean;
  isPeriod: boolean;
}

export function StatusBreakdownChart({ stats, isLoading, isPeriod }: Props) {
  const data = rows(stats?.statusBreakdown, LEAD_STATUSES);
  const total = data.reduce((n, r) => n + r.count, 0);
  return (
    <DimensionBreakdownChart
      title="Status"
      icon={PieChartIcon}
      data={data}
      isLoading={isLoading}
      topN={6}
      subtitle={isPeriod ? `${total} status change${total === 1 ? '' : 's'} in this period, by where they stand now` : `${total} lead${total === 1 ? '' : 's'} by current status`}
      colorFor={colourByLabel(LEAD_STATUSES, STATUS_COLOR)}
      emptyMessage={isPeriod ? 'No status changed in this period.' : 'No leads yet.'}
    />
  );
}

export function ClosingBreakdownChart({ stats, isLoading, isPeriod }: Props) {
  const data = rows(stats?.closings, CLOSING_STATUSES);
  const total = data.reduce((n, r) => n + r.count, 0);
  return (
    <DimensionBreakdownChart
      title="Closings"
      icon={Flag}
      data={data}
      isLoading={isLoading}
      topN={5}
      subtitle={`${total} lead${total === 1 ? '' : 's'} closed${isPeriod ? ' in this period' : ''} · ${stats?.summary.openings ?? 0} openings secured`}
      colorFor={colourByLabel(CLOSING_STATUSES, CLOSING_COLOR)}
      emptyMessage={isPeriod ? 'Nothing closed in this period.' : 'No closings yet.'}
    />
  );
}

export function FieldBreakdownChart({ stats, isLoading, isPeriod }: Props) {
  return (
    <DimensionBreakdownChart
      title="Fields"
      icon={Briefcase}
      data={rows(stats?.fields, LEAD_FIELDS)}
      isLoading={isLoading}
      emptyMessage={isPeriod ? 'No leads added in this period.' : 'No leads yet.'}
    />
  );
}

export function AddressBreakdownChart({ stats, isLoading, isPeriod }: Props) {
  const data = (stats?.addresses ?? []).map((a) => ({ label: a.key, count: a.count }));
  return (
    <DimensionBreakdownChart
      title="Addresses"
      icon={MapPin}
      data={data}
      isLoading={isLoading}
      emptyMessage={isPeriod ? 'No addresses on leads added in this period.' : 'No addresses recorded yet.'}
    />
  );
}
