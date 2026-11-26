// MyDashboardPage: your own sales figures (spec §10).

import { PageHeader } from '@/components/layout/PageHeader';
import { DateRangePresetFilter } from '@/components/dashboard/DateRangePresetFilter';
import { LeadStatsView } from '@/components/dashboard/LeadStatsView';
import { useMyDashboard } from '@/hooks/useDashboards';
import { usePeriod } from '@/hooks/usePeriod';

export default function MyDashboardPage() {
  const { period, setPeriod, window, isPeriod } = usePeriod();
  const { data, isLoading, isFetching, isError } = useMyDashboard(window);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="My Dashboard"
        subtitle="Your sales figures, from first call to closing"
        actions={
          <DateRangePresetFilter
            value={period}
            onChange={setPeriod}
            isRefreshing={isFetching && !isLoading}
            className="h-9 w-44 rounded-lg border border-border bg-card text-xs font-medium"
          />
        }
      />
      <LeadStatsView stats={data} isLoading={isLoading} isError={isError} isPeriod={isPeriod} />
    </div>
  );
}
