// ApplicantsPage: incoming applications from EXPA (spec §11), until approval
// — approved EPs move to the Approved page. IGV sees GV, IGT sees GTa and
// GTe; the LCP and Admin see the department selected. Not for BD.
//
// The department's TLs and VP (and the LCP and Admin) assign each applicant
// to a member; the tracking is shown here read-only and ticked by that member
// on My Applicants.

import { useCallback, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Link2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { ApplicationFilters } from '@/components/applications/ApplicationFilters';
import { ApplicantCards, ApplicantTable } from '@/components/applications/ApplicantTable';
import { APPLICANT_STATUSES } from '@/components/applications/ApplicationBits';
import { useApplicants, useAssignApplication, useUpdateTracking } from '@/hooks/useApplications';
import { ApplicationComments } from '@/components/applications/ApplicationComments';
import { LinkDialog } from '@/components/applications/Linking';
import { useDepartmentMembers } from '@/hooks/useDepartmentMembers';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import type { Application, ApplicationFilters as Filters, ApplicationTracking } from '@/types/application';

export default function ApplicantsPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  if (code !== 'IGV' && code !== 'IGT') return <Navigate to="/" replace />;
  return <Applicants key={code} code={code} />;
}

function Applicants({ code }: { code: 'IGV' | 'IGT' }) {
  const { user } = useAuth();
  const lower = code.toLowerCase();
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((f: Filters) => {
    setFilters(f);
    setPage(1);
  }, []);
  const { data, isLoading } = useApplicants(lower, filters, page);
  const rows = useMemo(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;

  const canAssign = canSwitchDepartment(user?.role) || user?.role === 'TEAM_LEADER' || user?.role === 'VP';
  const { data: dept = [] } = useDepartmentMembers(canAssign ? `dpt-${lower}` : null);
  const members = useMemo(() => dept.filter((m) => ['MEMBER', 'TEAM_LEADER', 'VP'].includes(m.role)), [dept]);
  const { mutate: assign } = useAssignApplication();
  const onAssign = useCallback((id: string, memberId: string | null) => assign({ id, memberId }), [assign]);

  // Your own assigned applicants can be ticked right here too.
  const { mutate: track } = useUpdateTracking();
  const onTrack = useCallback((id: string, changes: Partial<ApplicationTracking>) => track({ id, changes }), [track]);
  const [commentApp, setCommentApp] = useState<Application | null>(null);
  const [linking, setLinking] = useState(false);

  const tableProps = {
    code,
    rows,
    isLoading,
    emptyMessage: 'No applicants match. Try adjusting your filters.',
    members,
    canAssign,
    onAssign,
    onTrack,
    currentUserId: user?.id,
    onComment: setCommentApp,
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Applicants"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — incoming applications from EXPA until approval, refreshed every 30 minutes`}
        actions={
          <Button variant="outline" className="gap-1.5" onClick={() => setLinking(true)}>
            <Link2 size={15} /> Link applicant
          </Button>
        }
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <ApplicationFilters code={code} page="applicants" statuses={APPLICANT_STATUSES} onFiltersChange={changeFilters} />
      </div>

      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <ApplicantTable {...tableProps} />
      </div>
      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        <ApplicantCards {...tableProps} />
      </div>

      <PaginationBar
        page={data?.page ?? 1}
        totalPages={Math.max(1, Math.ceil(total / (data?.pageSize ?? 50)))}
        total={total}
        pageSize={data?.pageSize ?? 50}
        onPageChange={setPage}
      />

      <ApplicationComments app={commentApp} onClose={() => setCommentApp(null)} />
      {linking && <LinkDialog code={code} open onClose={() => setLinking(false)} />}
    </div>
  );
}
