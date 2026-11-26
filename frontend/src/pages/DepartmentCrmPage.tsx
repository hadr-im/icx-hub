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
import { ShieldCheck, UserRoundCog, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { LeadFilters } from '@/components/crm/LeadFilters';
import { LeadWorkspace } from '@/components/crm/LeadWorkspace';
import { ReassignDialog } from '@/components/crm/LeadDialogs';
import { MemberPicker, type PickerMember } from '@/components/team/MemberPicker';
import {
  useDepartmentLeads,
  useLeadOwners,
  useReassignLead,
  useWaitingCount,
} from '@/hooks/useLeads';
import { useDepartmentMembers } from '@/hooks/useDepartmentMembers';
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
    CRM_CODES.includes(code) &&
    !!user &&
    (canSwitchDepartment(user.role) ||
      own === 'BD' ||
      (own === code && (user.role === 'TEAM_LEADER' || user.role === 'VP')));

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

function WaitingCard({ count, active, onToggle }: { count: number; active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        'flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-2 text-left transition-colors hover:bg-muted/60',
        active && 'border-amber-500/50 bg-amber-500/5',
      )}
      title={active ? 'Show every lead' : 'Show only leads waiting for validation'}
    >
      <ShieldCheck size={18} className={count ? 'text-amber-600' : 'text-emerald-600'} />
      <span className="flex flex-col">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Waiting for validation
        </span>
        <span className="text-sm font-bold tabular-nums">{count}</span>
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

const POSITION: Record<string, string> = { VP: 'VP', TEAM_LEADER: 'TL', MEMBER: 'Member' };
const ORDER: Record<string, number> = { VP: 0, TEAM_LEADER: 1, MEMBER: 2 };

function TeamCrm({ code }: { code: DepartmentCode }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const brand = DEPARTMENT_BRAND[code];
  const lower = code.toLowerCase();

  const { data: active = [], isLoading: membersLoading } = useDepartmentMembers(`dpt-${lower}`);
  const { data: owners = [] } = useLeadOwners(lower);

  /*
    Who is offered (as asked): the LCP and Admin see the VP, the team leaders
    and the members; a VP and a TL see the team leaders and the members. The
    viewer never sees themselves — their own leads are My CRM. Anyone who has
    left but still owns leads is listed last, so their leads can be found and
    handed on.
  */
  const lcWide = canSwitchDepartment(user?.role);
  const roles = lcWide ? ['VP', 'TEAM_LEADER', 'MEMBER'] : ['TEAM_LEADER', 'MEMBER'];
  const members: PickerMember[] = [
    ...active
      .filter((m) => roles.includes(m.role) && m.id !== user?.id)
      .sort((a, b) => (ORDER[a.role] ?? 9) - (ORDER[b.role] ?? 9) || a.fullName.localeCompare(b.fullName))
      .map((m) => ({ id: m.id, fullName: m.fullName, position: POSITION[m.role] ?? m.role })),
    ...owners
      .filter((o) => o.isDisabled)
      .map((o) => ({ id: o.id, fullName: o.fullName, position: '', left: true })),
  ];

  const selectedId = params.get('member');
  const selected = members.find((m) => m.id === selectedId) ?? null;

  function select(id: string) {
    // A new member: their own CRM, unfiltered.
    setParams({ member: id });
  }

  const { filters, page, setPage, changeFilters } = usePagedFilters();
  const ready = !!selected;
  const { data, isLoading } = useDepartmentLeads(lower, { ...filters, ownerId: selected?.id }, page, ready);

  // Validators (the VP of this department, the LCP) get the member's queue.
  const validates = user?.role === 'LCP' || (user?.role === 'VP' && codeFromDepartmentId(user.departmentId) === code);
  const { data: waiting } = useWaitingCount(validates && ready ? lower : null, selected?.id);
  const showingWaiting = filters.validated === 'false';
  const toggleWaiting = useToggleWaiting(showingWaiting);

  // A leaver's leads are handed on from here, all at once or one by one.
  const canReassign =
    !!selected?.left &&
    (user?.role === 'TEAM_LEADER' || user?.role === 'VP') &&
    codeFromDepartmentId(user.departmentId) === code;
  const [reassigning, setReassigning] = useState(false);
  const { mutate: reassign, isPending: isReassigning } = useReassignLead();
  const firstLead = data?.data[0] ?? null;

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Team CRM"
        subtitle={brand.fullName}
        actions={
          ready && validates && waiting !== undefined ? (
            <WaitingCard count={waiting} active={showingWaiting} onToggle={toggleWaiting} />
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
        {canReassign && firstLead && (
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setReassigning(true)}>
            <UserRoundCog size={14} /> Reassign their leads
          </Button>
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
            <LeadFilters key={selected.id} onFiltersChange={changeFilters} />
          </div>
          <LeadWorkspace
            data={data}
            isLoading={isLoading}
            showProduct={code === 'IGT'}
            emptyMessage={`No leads match for ${selected.fullName}.`}
            onPageChange={setPage}
            owners={owners}
          />
        </>
      )}

      <ReassignDialog
        key={`reassign-${reassigning ? firstLead?.id : 'none'}`}
        lead={reassigning ? firstLead : null}
        otherLeadCount={owners.find((o) => o.id === selected?.id)?.leadCount ?? 1}
        isPending={isReassigning}
        onCancel={() => setReassigning(false)}
        onConfirm={(toOwnerId, allOfOwner) => {
          if (!firstLead) return;
          reassign(
            { id: firstLead.id, toOwnerId, allOfOwner },
            {
              onSuccess: () => {
                setReassigning(false);
                // Follow the leads to their new owner.
                if (allOfOwner) setParams({ member: toOwnerId });
              },
            },
          );
        }}
      />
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
        actions={waiting !== undefined ? <WaitingCard count={waiting} active={showingWaiting} onToggle={toggleWaiting} /> : null}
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
