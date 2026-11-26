// MyApplicantsPage: the applicants assigned to you (spec §11), until
// approval, with their tracking for you to tick: contacted, process group,
// moral interview, then technical interview and task (GT) or the
// introduction video (GV), and notes.

import { useCallback, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { ApplicationFilters } from '@/components/applications/ApplicationFilters';
import { ApplicantCards, ApplicantTable } from '@/components/applications/ApplicantTable';
import { MY_APPLICANT_STATUSES } from '@/components/applications/ApplicationBits';
import { useMyApplicants, useUpdateTracking } from '@/hooks/useApplications';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import type { Application, ApplicationFilters as Filters, ApplicationTracking } from '@/types/application';
import { ApplicationComments } from '@/components/applications/ApplicationComments';

export default function MyApplicantsPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  // Applicants are assigned to members, TLs and VPs of IGV and IGT.
  if ((code !== 'IGV' && code !== 'IGT') || canSwitchDepartment(user?.role)) return <Navigate to="/" replace />;
  return <MyApplicants key={code} code={code} />;
}

function MyApplicants({ code }: { code: 'IGV' | 'IGT' }) {
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((f: Filters) => {
    setFilters(f);
    setPage(1);
  }, []);
  const { data, isLoading } = useMyApplicants(code.toLowerCase(), filters, page);
  const rows = useMemo(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;

  const { mutate: track } = useUpdateTracking();
  const [commentApp, setCommentApp] = useState<Application | null>(null);
  const onTrack = useCallback(
    (id: string, changes: Partial<ApplicationTracking>) => track({ id, changes }),
    [track],
  );

  const tableProps = {
    code,
    rows,
    isLoading,
    mine: true,
    onTrack,
    onComment: setCommentApp,
    emptyMessage: 'No applicants assigned to you yet. Your team leader assigns them from Applicants.',
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="My Applicants"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — the applicants assigned to you, until approval`}
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <ApplicationFilters code={code} page="applicants" statuses={MY_APPLICANT_STATUSES} onFiltersChange={changeFilters} />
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
    </div>
  );
}
