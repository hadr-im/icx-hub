// GlobalDashboardPage: department-wide performance with the member
// leaderboard (spec §10). VP for their department; the LCP and Admin for the
// one selected in the sidebar.

import { Navigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { DateRangePresetFilter } from '@/components/dashboard/DateRangePresetFilter';
import { LeadStatsView } from '@/components/dashboard/LeadStatsView';
import { LeaderboardChart } from '@/components/dashboard/LeaderboardChart';
import { ExpaSection } from '@/components/dashboard/ExpaSection';
import { TrendsChart } from '@/components/dashboard/TrendsChart';
import { useDepartmentDashboard } from '@/hooks/useDashboards';
import { usePeriod } from '@/hooks/usePeriod';
import { useAuth } from '@/hooks/useAuth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';

export default function GlobalDashboardPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  if (code === 'BD') return <Navigate to="/bd/dashboard" replace />;
  if (!code) return <Navigate to="/" replace />;
  return <GlobalDashboard key={code} code={code} />;
}

function GlobalDashboard({ code }: { code: 'IGV' | 'IGT' }) {
  const { period, setPeriod, window, isPeriod } = usePeriod();
  const { data, isLoading, isFetching, isError } = useDepartmentDashboard(code.toLowerCase(), window);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Global Overview"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — department-wide performance`}
        actions={
          <DateRangePresetFilter
            value={period}
            onChange={setPeriod}
            isRefreshing={isFetching && !isLoading}
            className="h-9 w-44 rounded-lg border border-border bg-card text-xs font-medium"
          />
        }
      />
      <LeadStatsView
        stats={data}
        isLoading={isLoading}
        isError={isError}
        isPeriod={isPeriod}
        // As in the EPs Tracking Tool: leaderboard and trends side by side under the cards.
        highlight={
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <LeaderboardChart data={data?.leaderboard} isLoading={isLoading} />
            <TrendsChart data={data?.expa?.trends} isLoading={isLoading} isPeriod={isPeriod} />
          </div>
        }
        footer={<ExpaSection expa={data?.expa} isLoading={isLoading} isPeriod={isPeriod} showBackgrounds={code === 'IGT'} />}
      />
    </div>
  );
}
