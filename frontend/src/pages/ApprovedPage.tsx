// ApprovedPage: approved, realised, finished and completed EPs from EXPA
// (spec §11), for team leaders, VPs, the LCP and the Admin — all of whom
// assign the member who follows each EP and comment.

import { useCallback, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, MessageSquare, Target, User, UserPlus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { initialsFor } from '@/components/layout/UserAvatar';
import { BandedTable, type BandGroup } from '@/components/ui/banded-table';
import { TruncatedText } from '@/components/crm/cells/TruncatedText';
import { DateCell } from '@/components/crm/cells/DateCell';
import { MobileCard, CardInfoRow, CardSection } from '@/components/crm/MobileCard';
import { CommentSheet } from '@/components/comments/CommentSheet';
import { ApplicationFilters } from '@/components/applications/ApplicationFilters';
import {
  APPROVED_STATUSES,
  CvLink,
  ExpaLink,
  MemberCommittee,
  ProductBadge,
  StatusPill,
} from '@/components/applications/ApplicationBits';
import {
  useAddApplicationComment,
  useApplicationComments,
  useApproved,
  useAssignApplication,
} from '@/hooks/useApplications';
import { useDepartmentMembers } from '@/hooks/useDepartmentMembers';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import type { Application, ApplicationFilters as Filters } from '@/types/application';

const col = createColumnHelper<Application>();

const GROUPS: BandGroup[] = [
  { label: 'EP', tone: 1, columnIds: ['fullName'] },
  { label: 'Follow-up', tone: 2, columnIds: ['member', 'status'] },
  { label: 'EP Data', tone: 3, columnIds: ['personId', 'cv', 'dateApproved', 'homeLc', 'homeMc'] },
  { label: 'Opportunity', tone: 4, columnIds: ['opportunity', 'product', 'organisation'] },
  { label: 'Dates', tone: 5, columnIds: ['start', 'rea', 'finish', 'comp'] },
  { label: 'Comments', tone: 1, columnIds: ['comments'] },
];

// EXPA keeps one end date; it is the finish date or the completion date by status.
const endIf = (a: Application, status: string) => (a.status === status ? a.experienceEndDate : null);

interface Member {
  id: string;
  fullName: string;
}

// The member's initials in a small blue disc, as on the outgoing app's Approved page.
function Initials({ name }: { name: string }) {
  return (
    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-aiesec-blue/10 text-aiesec-blue font-semibold text-[9px]">
      {initialsFor(name)}
    </span>
  );
}

/*
  Who follows the EP, and since when. The department's TLs and VP pick from
  a compact select (the outgoing app's member picker); everyone else sees
  the same chip without the menu.
*/
function MemberCell({
  app,
  members,
  canAssign,
  onAssign,
}: {
  app: Application;
  members: Member[];
  canAssign: boolean;
  onAssign: (memberId: string | null) => void;
}) {
  const since = app.assignedAt ? (
    <span className="text-[10px] text-muted-foreground">
      on <DateCell value={app.assignedAt} />
    </span>
  ) : null;
  const current = app.assignedMember;

  if (!canAssign) {
    return current ? (
      <span className="flex flex-col items-center gap-0.5">
        <span className="inline-flex h-7 max-w-48 items-center gap-1.5 rounded-lg border px-2">
          <Initials name={current.fullName} />
          <span className="truncate text-xs font-medium text-foreground">{current.fullName}</span>
        </span>
        {since}
      </span>
    ) : (
      <span className="text-muted-foreground text-xs">—</span>
    );
  }

  return (
    <span className="flex flex-col items-center gap-0.5">
      <Select value={current?.id ?? ''} onValueChange={(v) => onAssign(!v || v === '__none__' ? null : String(v))}>
        <SelectTrigger
          className="h-7 w-auto min-w-32 max-w-48 border rounded-lg px-2 gap-1.5 bg-transparent focus:ring-1 focus:ring-aiesec-blue/30"
          aria-label="Assigned member"
        >
          {current ? (
            <div className="flex items-center gap-1.5 overflow-hidden flex-1 min-w-0">
              <Initials name={current.fullName} />
              <span className="truncate text-xs font-medium text-foreground">{current.fullName}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-muted-foreground flex-1">
              <UserPlus size={12} strokeWidth={1.8} />
              <span className="text-xs">Assign</span>
            </div>
          )}
        </SelectTrigger>
        <SelectContent className="w-auto! min-w-40">
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id} label={m.fullName}>
              <div className="flex items-center gap-2">
                <Initials name={m.fullName} />
                <span className="text-sm">{m.fullName}</span>
              </div>
            </SelectItem>
          ))}
          {members.length === 0 && (
            <div className="px-3 py-3 text-xs text-muted-foreground text-center">No members found</div>
          )}
          {current && (
            <SelectItem value="__none__" label="Unassign">
              <span className="text-sm text-muted-foreground">Unassign</span>
            </SelectItem>
          )}
        </SelectContent>
      </Select>
      {since}
    </span>
  );
}

function CommentsButton({ app, onOpen }: { app: Application; onOpen: (a: Application) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(app)}
      className="inline-flex items-center gap-1.5 text-xs font-semibold underline text-foreground hover:text-aiesec-blue transition-colors"
    >
      View comments
      {app.commentCount > 0 && (
        <span className="no-underline inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 text-[9px] font-bold text-white">
          {app.commentCount > 9 ? '9+' : app.commentCount}
        </span>
      )}
    </button>
  );
}

export default function ApprovedPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  if (code !== 'IGV' && code !== 'IGT') return <Navigate to="/" replace />;
  return <Approved key={code} code={code} />;
}

function Approved({ code }: { code: 'IGV' | 'IGT' }) {
  const { user } = useAuth();
  const lower = code.toLowerCase();
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((f: Filters) => {
    setFilters(f);
    setPage(1);
  }, []);

  const { data, isLoading } = useApproved(lower, filters, page);
  const rows = useMemo(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;

  // TLs and VPs of the department assign, and the LCP and Admin for the one selected.
  const canAssign = canSwitchDepartment(user?.role) || user?.role === 'TEAM_LEADER' || user?.role === 'VP';
  const { data: dept = [] } = useDepartmentMembers(canAssign ? `dpt-${lower}` : null);
  const members = useMemo(
    () => dept.filter((m) => ['MEMBER', 'TEAM_LEADER', 'VP'].includes(m.role)),
    [dept],
  );
  const { mutate: assign } = useAssignApplication();

  const [commentApp, setCommentApp] = useState<Application | null>(null);
  const { data: comments = [], isLoading: commentsLoading } = useApplicationComments(commentApp?.id ?? null);
  const { mutate: addComment, isPending: sending } = useAddApplicationComment();

  const columns = useMemo(
    () => [
      col.accessor('fullName', { header: 'Full Name', cell: (i) => <TruncatedText value={i.getValue()} className="text-sm font-semibold truncate max-w-44 block" />, meta: { sticky: 'left', minWidth: 200 } }),
      col.display({
        id: 'member',
        header: 'Member',
        cell: ({ row }) => (
          <MemberCell app={row.original} members={members} canAssign={canAssign} onAssign={(memberId) => assign({ id: row.original.id, memberId })} />
        ),
        meta: { minWidth: 190 },
      }),
      col.accessor('status', { header: 'Status', cell: (i) => <StatusPill status={i.getValue()} />, meta: { minWidth: 120 } }),
      col.accessor('personId', { header: 'EP ID', cell: (i) => <ExpaLink id={i.getValue()} kind="people" />, meta: { minWidth: 100 } }),
      col.accessor('cvUrl', { id: 'cv', header: 'CV', cell: (i) => <CvLink url={i.getValue()} />, meta: { minWidth: 110 } }),
      col.accessor('dateApproved', { header: 'Approval Date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 130 } }),
      col.accessor('homeLc', { header: 'Home LC', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-40 block" />, meta: { minWidth: 170 } }),
      col.display({ id: 'homeMc', header: 'Home MC', cell: ({ row }) => <MemberCommittee name={row.original.homeMc} country={row.original.homeMcCountry} />, meta: { minWidth: 160 } }),
      col.accessor('opportunityTitle', { id: 'opportunity', header: 'Opportunity', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
      col.accessor('product', { header: 'Product', cell: (i) => <ProductBadge product={i.getValue()} />, meta: { minWidth: 90 } }),
      col.accessor('organisation', { header: 'Opportunity Provider', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
      col.accessor('experienceStartDate', { id: 'start', header: 'Start Date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 120 } }),
      col.accessor('dateRealized', { id: 'rea', header: 'REA Date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 120 } }),
      col.display({ id: 'finish', header: 'Finish Date', cell: ({ row }) => <DateCell value={endIf(row.original, 'finished')} />, meta: { minWidth: 120 } }),
      col.display({ id: 'comp', header: 'Comp Date', cell: ({ row }) => <DateCell value={endIf(row.original, 'completed')} />, meta: { minWidth: 120 } }),
      col.display({ id: 'comments', header: 'Comments', cell: ({ row }) => <CommentsButton app={row.original} onOpen={setCommentApp} />, meta: { minWidth: 140 } }),
    ],
    [members, canAssign, assign],
  );

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Approved EPs"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — approved, realised, finished and completed, from EXPA`}
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <ApplicationFilters code={code} page="approved" statuses={APPROVED_STATUSES} onFiltersChange={changeFilters} />
      </div>

      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <BandedTable
          rows={rows}
          columns={columns}
          groups={GROUPS}
          isLoading={isLoading}
          getRowId={(a) => a.id}
          emptyMessage="No approved EPs match. Try adjusting your filters."
        />
      </div>

      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">No approved EPs match.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((a) => (
              <MobileCard
                key={a.id}
                fullName={a.fullName}
                subline={<span className="inline-flex items-center gap-1.5"><ProductBadge product={a.product} /> · approved <DateCell value={a.dateApproved} /></span>}
                headerRight={<StatusPill status={a.status} />}
                footer={
                  <div className="flex items-center justify-between gap-2">
                    <MemberCell app={a} members={members} canAssign={canAssign} onAssign={(memberId) => assign({ id: a.id, memberId })} />
                    <button type="button" onClick={() => setCommentApp(a)} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold hover:text-aiesec-blue">
                      <MessageSquare size={13} /> Comments{a.commentCount > 0 ? ` (${a.commentCount})` : ''}
                    </button>
                  </div>
                }
              >
                <CardSection label="EP" icon={User}>
                  <CardInfoRow label="EP ID" value={<ExpaLink id={a.personId} kind="people" />} copyValue={a.personId} />
                  <CardInfoRow label="CV" value={a.cvUrl ? <CvLink url={a.cvUrl} /> : null} />
                  <CardInfoRow label="Home LC" value={a.homeLc} />
                  <CardInfoRow label="Home MC" value={<MemberCommittee name={a.homeMc} country={a.homeMcCountry} />} />
                </CardSection>
                <CardSection label="Opportunity" icon={Target}>
                  <CardInfoRow label="Opportunity" value={a.opportunityTitle} />
                  <CardInfoRow label="Provider" value={a.organisation} />
                </CardSection>
                <CardSection label="Dates" icon={CalendarDays}>
                  <CardInfoRow label="Start" value={a.experienceStartDate ? <DateCell value={a.experienceStartDate} /> : null} />
                  <CardInfoRow label="REA" value={a.dateRealized ? <DateCell value={a.dateRealized} /> : null} />
                  <CardInfoRow label="Finish" value={endIf(a, 'finished') ? <DateCell value={endIf(a, 'finished')} /> : null} />
                  <CardInfoRow label="Completed" value={endIf(a, 'completed') ? <DateCell value={endIf(a, 'completed')} /> : null} />
                </CardSection>
              </MobileCard>
            ))}
          </ul>
        )}
      </div>

      <PaginationBar
        page={data?.page ?? 1}
        totalPages={Math.max(1, Math.ceil(total / (data?.pageSize ?? 50)))}
        total={total}
        pageSize={data?.pageSize ?? 50}
        onPageChange={setPage}
      />

      <CommentSheet
        open={!!commentApp}
        subject={commentApp?.fullName ?? ''}
        comments={comments}
        isLoading={commentsLoading}
        canComment
        isSending={sending}
        onSend={(body, done) => commentApp && addComment({ id: commentApp.id, body }, { onSuccess: done })}
        onClose={() => setCommentApp(null)}
      />
    </div>
  );
}
