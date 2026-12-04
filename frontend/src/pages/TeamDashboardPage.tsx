// TeamDashboardPage: one member's figures (spec §10), picked with the same
// "View stats for" picker as Team CRM. Empty until someone is picked; the
// whole department is on the Global dashboard.

import { Navigate } from 'react-router-dom';
import { useState } from 'react';
import { Users, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { DateRangePresetFilter } from '@/components/dashboard/DateRangePresetFilter';
import { LeadStatsView } from '@/components/dashboard/LeadStatsView';
import { MemberPicker } from '@/components/team/MemberPicker';
import { useDepartmentDashboard } from '@/hooks/useDashboards';
import { useTeamPickerMembers } from '@/hooks/useTeamPickerMembers';
import { usePeriod } from '@/hooks/usePeriod';
import { useAuth } from '@/hooks/useAuth';
import { codeFromDepartmentId, DEPARTMENT_BRAND, type DepartmentCode } from '@/lib/departmentBrand';
import { canSwitchDepartment } from '@/types/auth';
import { cn } from '@/lib/utils';

export default function TeamDashboardPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  // BD's Team Dashboard (its VP's and managers' own figures) is for the LCP
  // and Admin; BD's own people use BD's Global Dashboard.
  if (code === 'BD' && !canSwitchDepartment(user?.role)) return <Navigate to="/bd/dashboard" replace />;
  if (!code) return <Navigate to="/" replace />;
  return <TeamDashboard key={code} code={code} />;
}

function TeamDashboard({ code }: { code: DepartmentCode }) {
  const { period, setPeriod, window, isPeriod } = usePeriod();
  const { members, isLoading: membersLoading } = useTeamPickerMembers(code);
  const [memberId, setMemberId] = useState<string | null>(null);
  const selected = members.find((m) => m.id === memberId) ?? null;

  // Nothing is loaded until a member is picked.
  const { data, isLoading, isFetching, isError } = useDepartmentDashboard(
    selected ? code.toLowerCase() : null,
    window,
    selected?.id,
  );

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={selected ? `${selected.fullName}'s Dashboard` : 'Team Dashboard'}
        subtitle={selected ? `Their ${code} sales figures` : DEPARTMENT_BRAND[code].fullName}
        actions={
          <DateRangePresetFilter
            value={period}
            onChange={setPeriod}
            isRefreshing={isFetching && !isLoading}
            className="h-9 w-44 rounded-lg border border-border bg-card text-xs font-medium"
          />
        }
      />

      <div className="shrink-0 px-4 md:px-6 py-3 border-b bg-background flex items-center gap-3 flex-wrap">
        <label htmlFor="member-picker" className="text-sm font-medium shrink-0">
          View stats for:
        </label>
        <MemberPicker
          members={members}
          isLoading={membersLoading}
          selectedId={selected?.id ?? null}
          onSelect={setMemberId}
          placeholder="Select a member…"
        />
        <div
          className={cn(
            'transition-all duration-300 ease-in-out overflow-hidden flex items-center',
            selected ? 'w-8 opacity-100 ml-1' : 'w-0 opacity-0 ml-0',
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => setMemberId(null)}
            aria-label="Clear selection"
            title="Clear selection"
            tabIndex={selected ? 0 : -1}
          >
            <X size={16} />
          </Button>
        </div>
      </div>

      {selected ? (
        <LeadStatsView stats={data} isLoading={isLoading} isError={isError} isPeriod={isPeriod} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <Users size={36} className="text-muted-foreground/30" strokeWidth={1.5} />
          <p className="max-w-xs text-sm text-muted-foreground">Pick a member above to see their stats.</p>
        </div>
      )}
    </div>
  );
}
