// DepartmentCrmPage: a department's whole CRM, /crm/igv or /crm/igt
// (spec §6, §9).
//
//   TL, VP        their own department; they edit only their own leads
//   BD            both IGV and IGT, to review and validate
//   LCP, Admin    whichever department is selected
//
// Everyone else sees every column read-only and can comment; what each may
// change is in each lead's permissions, decided by the server.

import { useCallback, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { LeadFilters } from '@/components/crm/LeadFilters';
import { LeadWorkspace } from '@/components/crm/LeadWorkspace';
import { useDepartmentLeads, useLeadOwners, useWaitingCount } from '@/hooks/useLeads';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND, type DepartmentCode } from '@/lib/departmentBrand';
import type { LeadFilters as Filters } from '@/types/lead';
import { cn } from '@/lib/utils';

const CRM_CODES: DepartmentCode[] = ['IGV', 'IGT'];

export default function DepartmentCrmPage() {
  const { code: param = '' } = useParams();
  const code = param.toUpperCase() as DepartmentCode;
  const { user } = useAuth();
  const own = codeFromDepartmentId(user?.departmentId);

  // Who may open which department; the server enforces the same.
  const allowed =
    CRM_CODES.includes(code) &&
    !!user &&
    (canSwitchDepartment(user.role) ||
      own === 'BD' ||
      (own === code && (user.role === 'TEAM_LEADER' || user.role === 'VP')));

  if (!allowed) return <Navigate to="/" replace />;
  // Keyed so switching IGV ↔ IGT starts with fresh filters and page.
  return <DepartmentCrm key={code} code={code} />;
}

function DepartmentCrm({ code }: { code: DepartmentCode }) {
  const { user } = useAuth();
  const [, setParams] = useSearchParams();
  const brand = DEPARTMENT_BRAND[code];
  const lower = code.toLowerCase();

  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((next: Filters) => {
    setFilters(next);
    setPage(1);
  }, []);

  const { data, isLoading } = useDepartmentLeads(lower, filters, page);
  const { data: owners } = useLeadOwners(lower);

  // Validators (BD, the VP, the LCP) get the queue size up top; not the Admin.
  const own = codeFromDepartmentId(user?.departmentId);
  const validates = user?.role === 'LCP' || own === 'BD' || (user?.role === 'VP' && own === code);
  const { data: waiting } = useWaitingCount(validates ? lower : null);
  const showingWaiting = filters.validated === 'false';

  const waitingBadge =
    validates && waiting !== undefined ? (
      <button
        type="button"
        onClick={() =>
          setParams((prev) => {
            const next = new URLSearchParams(prev);
            if (showingWaiting) next.delete('validated');
            else next.set('validated', 'false');
            return next;
          })
        }
        className={cn(
          'flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-2 text-left transition-colors hover:bg-muted/60',
          showingWaiting && 'border-amber-500/50 bg-amber-500/5',
        )}
        title={showingWaiting ? 'Show every lead' : 'Show only leads waiting for validation'}
      >
        <ShieldCheck size={18} className={waiting ? 'text-amber-600' : 'text-emerald-600'} />
        <span className="flex flex-col">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Waiting for validation
          </span>
          <span className="text-sm font-bold tabular-nums">{waiting}</span>
        </span>
      </button>
    ) : null;

  return (
    <div className="flex flex-col h-full">
      <PageHeader title={`${brand.label} CRM`} subtitle={brand.fullName} actions={waitingBadge} />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <LeadFilters onFiltersChange={changeFilters} owners={owners ?? []} />
      </div>

      <LeadWorkspace
        data={data}
        isLoading={isLoading}
        showProduct={code === 'IGT'}
        emptyMessage={`No ${brand.label} leads match. Try adjusting your filters.`}
        onPageChange={setPage}
        owners={owners}
      />
    </div>
  );
}
