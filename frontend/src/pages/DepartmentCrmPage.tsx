// /crm/igv and /crm/igt — a department's CRM, seen from above (spec §6, §9).
//
//   TL, VP, LCP, Admin   Team CRM: pick a member, see their CRM
//   BD                   the review view: every lead of the department at
//                        once, with the queue of leads waiting for validation
//
// Only a lead's owner edits it; everyone here views and comments, and the
// validators validate. What each may do with each lead comes from the server.

import { useCallback, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { LeadFilters } from '@/components/crm/LeadFilters';
import { LeadWorkspace } from '@/components/crm/LeadWorkspace';
import { ContactedBadge } from '@/components/crm/ContactedBadge';
import { BulkReassignDialog } from '@/components/crm/LeadDialogs';
import { MemberPicker } from '@/components/team/MemberPicker';
import { useDepartmentLeads, useLeadOwners, useReassignLeads, useWaitingCount } from '@/hooks/useLeads';
import { useTeamPickerMembers } from '@/hooks/useTeamPickerMembers';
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

  const allowed =
    !!user &&
    // BD's Team CRM (its people's sales CRMs): the LCP and Admin only.
    ((code === 'BD' && canSwitchDepartment(user.role)) ||
      (CRM_CODES.includes(code) &&
        (canSwitchDepartment(user.role) ||
          own === 'BD' ||
          (own === code && (user.role === 'TEAM_LEADER' || user.role === 'VP')))));

  if (!allowed) return <Navigate to="/" replace />;
  // Keyed so switching IGV ↔ IGT starts fresh.
  return own === 'BD' && !canSwitchDepartment(user.role) ? (
    <ReviewCrm key={code} code={code} />
  ) : (
    <TeamCrm key={code} code={code} />
  );
}

// ─── Shared bits ───────────────────────────────────────────────────────────

function usePagedFilters() {
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((next: Filters) => {
    setFilters(next);
    setPage(1);
  }, []);
  return { filters, page, setPage, changeFilters };
}

/*
  "Waiting for validation 5/12" with a bar, like "Leads contacted". A button:
  it filters the list to the waiting ones and back.
*/
function WaitingCard({
  count,
  total,
  active,
  onToggle,
  validatedView = false,
}: {
  count: number;
  total: number;
  active: boolean;
  onToggle: () => void;
  // BD: the same card, counting the validated ones instead.
  validatedView?: boolean;
}) {
  const shown = validatedView ? total - count : count;
  const pct = total > 0 ? (shown / total) * 100 : 0;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        'flex min-w-52 flex-col gap-1.5 rounded-lg border bg-card px-3.5 py-2 text-left transition-colors hover:bg-muted/60',
        active && 'border-amber-500/50 bg-amber-500/5',
      )}
      title={active ? 'Show every lead' : 'Show only leads waiting for validation'}
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {validatedView ? 'Leads validated' : 'Waiting for validation'}
        </span>
        <span className="text-xs font-bold tabular-nums">
          {shown}
          <span className="font-medium text-muted-foreground">/{total}</span>
        </span>
      </span>
      <span className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <span
          className={cn('block h-full rounded-full transition-all duration-300', validatedView ? 'bg-aiesec-blue' : 'bg-amber-500')}
          style={{ width: `${pct}%` }}
        />
      </span>
    </button>
  );
}

function useToggleWaiting(active: boolean) {
  const [, setParams] = useSearchParams();
  return () =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (active) next.delete('validated');
      else next.set('validated', 'false');
      return next;
    });
}

// ─── Team CRM (TL, VP, LCP, Admin) ─────────────────────────────────────────

function TeamCrm({ code }: { code: DepartmentCode }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const brand = DEPARTMENT_BRAND[code];
  const lower = code.toLowerCase();

  const { members, owners, isLoading: membersLoading } = useTeamPickerMembers(code);

  const selectedId = params.get('member');
  const selected = members.find((m) => m.id === selectedId) ?? null;

  function select(id: string) {
    // A new member: their own CRM, unfiltered.
    setParams({ member: id });
    setPicked([]);
  }

  const { filters, page, setPage, changeFilters } = usePagedFilters();
  const ready = !!selected;
  const { data, isLoading } = useDepartmentLeads(lower, { ...filters, ownerId: selected?.id }, page, ready);

  // Validators (the VP of this department, the LCP) get the member's queue.
  // BD leads need no validation, so BD's Team CRM has no queue at all.
  const noValidation = code === 'BD';
  const validates =
    !noValidation && (user?.role === 'LCP' || (user?.role === 'VP' && codeFromDepartmentId(user.departmentId) === code));
  const { data: waiting } = useWaitingCount(validates && ready ? lower : null, selected?.id);
  const showingWaiting = filters.validated === 'false';
  const toggleWaiting = useToggleWaiting(showingWaiting);

  // A leaver's leads are handed on from here, all at once or one by one.
  // TLs and VP of this department, the LCP and the Admin (any department).
  const canReassign =
    !!selected?.left &&
    (canSwitchDepartment(user?.role) ||
      ((user?.role === 'TEAM_LEADER' || user?.role === 'VP') && codeFromDepartmentId(user.departmentId) === code));
  const [reassigning, setReassigning] = useState(false);
  const { mutate: reassignMany, isPending: isReassigning } = useReassignLeads();
  // Ticked leads (a leaver's CRM only), cleared on a new member, filter or page.
  const [picked, setPicked] = useState<string[]>([]);
  const selection = canReassign ? { selectedIds: picked, setSelectedIds: setPicked } : undefined;

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Team CRM"
        subtitle={brand.fullName}
        actions={
          ready ? (
            <div className="flex items-center gap-2">
              {validates && selected?.position !== 'VP' && waiting !== undefined && (
                <WaitingCard count={waiting.waiting} total={waiting.total} active={showingWaiting} onToggle={toggleWaiting} />
              )}
              {data && <ContactedBadge contacted={data.contacted} total={data.total} />}
            </div>
          ) : null
        }
      />

      {/* Member picker bar */}
      <div className="shrink-0 px-4 md:px-6 py-3 border-b bg-background flex items-center gap-3 flex-wrap">
        <label htmlFor="member-picker" className="text-sm font-medium shrink-0">
          Viewing member:
        </label>
        <MemberPicker members={members} isLoading={membersLoading} selectedId={selected?.id ?? null} onSelect={select} />
        {selected && data && (
          <span className="text-sm text-muted-foreground">
            {data.total} lead{data.total !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {!ready && !membersLoading && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <Users size={36} className="text-muted-foreground/30" strokeWidth={1.5} />
          <p className="max-w-xs text-sm text-muted-foreground">
            Pick a member above to see their CRM.
          </p>
        </div>
      )}

      {ready && (
        <>
          <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
            {/* Keyed: a new member starts with an empty filter bar. */}
            <LeadFilters
              key={selected.id}
              onFiltersChange={(f) => {
                changeFilters(f);
                setPicked([]);
              }}
              showValidation={selected.position !== 'VP' && !noValidation}
              actions={
                canReassign ? (
                  <Button onClick={() => setReassigning(true)} disabled={picked.length === 0} className="h-8 gap-1.5 text-xs">
                    Reassign{picked.length ? ` (${picked.length})` : ''}
                  </Button>
                ) : undefined
              }
            />
          </div>
          <LeadWorkspace
            showValidation={selected.position !== 'VP' && !noValidation}
            data={data}
            isLoading={isLoading}
            showProduct={code === 'IGT'}
            emptyMessage={`No leads match for ${selected.fullName}.`}
            onPageChange={(p) => {
              setPage(p);
              setPicked([]);
            }}
            selection={selection}
            owners={owners}
          />
        </>
      )}

      {selected && (
        <BulkReassignDialog
          key={reassigning ? 'open' : 'closed'}
          open={reassigning}
          count={picked.length}
          leaverId={selected.id}
          leaverName={selected.fullName}
          departmentCode={code}
          isPending={isReassigning}
          onCancel={() => setReassigning(false)}
          onConfirm={(toOwnerId) =>
            reassignMany(
              { leadIds: picked, toOwnerId },
              {
                onSuccess: () => {
                  setReassigning(false);
                  setPicked([]);
                },
              },
            )
          }
        />
      )}
    </div>
  );
}

// ─── BD review (both CRMs, everyone's leads) ───────────────────────────────

function ReviewCrm({ code }: { code: DepartmentCode }) {
  const brand = DEPARTMENT_BRAND[code];
  const lower = code.toLowerCase();

  const { filters, page, setPage, changeFilters } = usePagedFilters();
  const { data, isLoading } = useDepartmentLeads(lower, filters, page);
  const { data: owners } = useLeadOwners(lower);
  const { data: waiting } = useWaitingCount(lower);
  const showingWaiting = filters.validated === 'false';
  const toggleWaiting = useToggleWaiting(showingWaiting);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={`${brand.label} CRM`}
        subtitle={brand.fullName}
        actions={
          waiting !== undefined ? (
            <WaitingCard
              count={waiting.waiting}
              total={waiting.total}
              active={showingWaiting}
              onToggle={toggleWaiting}
              validatedView
            />
          ) : null
        }
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <LeadFilters onFiltersChange={changeFilters} owners={owners ?? []} />
      </div>

      <LeadWorkspace
        data={data}
        isLoading={isLoading}
        showProduct={code === 'IGT'}
        showOwner
        emptyMessage={`No ${brand.label} leads match. Try adjusting your filters.`}
        onPageChange={setPage}
        owners={owners}
      />
    </div>
  );
}
