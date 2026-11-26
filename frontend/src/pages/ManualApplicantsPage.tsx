// ManualApplicantsPage: applicants in the offline process (spec §11), added
// by hand because they are not on EXPA yet. Tracked like the others; when
// they apply, "Link" on their EXPA row moves the tracking over and they show
// here under "Linked". TLs and VPs (and the LCP and Admin) add and edit;
// everyone in the department sees them.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { Link2, Loader2, Pencil, Plus, Trash2, Unlink } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SoftBadge } from '@/components/ui/soft-badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BandedTable, type BandGroup } from '@/components/ui/banded-table';
import { FilterBar } from '@/components/filters/FilterBar';
import { TruncatedText } from '@/components/crm/cells/TruncatedText';
import { DateCell } from '@/components/crm/cells/DateCell';
import { EditableTextCell } from '@/components/crm/cells/EditableTextCell';
import { ToggleCell } from '@/components/crm/cells/LeadCells';
import { MobileCard, CardBlockRow, CardInfoRow, CardSection } from '@/components/crm/MobileCard';
import { CvLink, ProductBadge } from '@/components/applications/ApplicationBits';
import { MemberCell } from '@/components/applications/MemberCell';
import { CommentCorner, CommentsLink } from '@/components/applications/CommentMarks';
import { ApplicationComments } from '@/components/applications/ApplicationComments';
import { ManualApplicantDialog } from '@/components/applications/ManualApplicantDialog';
import {
  useAssignApplication,
  useDeleteManual,
  useManualApplicants,
  useUnlinkManual,
  useUpdateTracking,
} from '@/hooks/useApplications';
import { LinkDialog } from '@/components/applications/Linking';
import { useDepartmentMembers } from '@/hooks/useDepartmentMembers';
import { useAuth } from '@/hooks/useAuth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import type { Application, ApplicationTracking } from '@/types/application';
import { cn } from '@/lib/utils';

type Flag = Exclude<keyof ApplicationTracking, 'notes'>;
const FLAGS: { key: Flag; label: string; only?: 'GV' | 'GT' }[] = [
  { key: 'contacted', label: 'Contacted' },
  { key: 'processGroup', label: 'Process Group' },
  { key: 'moralInterview', label: 'Moral Interview' },
  { key: 'technicalInterview', label: 'Technical Interview', only: 'GT' },
  { key: 'task', label: 'Task', only: 'GT' },
  { key: 'introVideo', label: 'Introduction Video', only: 'GV' },
];

const col = createColumnHelper<Application>();

export default function ManualApplicantsPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  if (code !== 'IGV' && code !== 'IGT') return <Navigate to="/" replace />;
  return <ManualApplicants key={code} code={code} />;
}

function ManualApplicants({ code }: { code: 'IGV' | 'IGT' }) {
  const { user } = useAuth();
  const lower = code.toLowerCase();
  const flags = useMemo(() => FLAGS.filter((f) => !f.only || f.only === (code === 'IGV' ? 'GV' : 'GT')), [code]);

  const [linked, setLinked] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useManualApplicants(lower, search ? { search } : {}, page, linked);
  const rows = useMemo(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;

  // TLs and VPs of the department, the LCP and the Admin add, edit, assign and delete.
  const manages = canSwitchDepartment(user?.role) || user?.role === 'TEAM_LEADER' || user?.role === 'VP';
  const { data: dept = [] } = useDepartmentMembers(manages ? `dpt-${lower}` : null);
  const members = useMemo(() => dept.filter((m) => ['MEMBER', 'TEAM_LEADER', 'VP'].includes(m.role)), [dept]);
  const { mutate: assign } = useAssignApplication();
  const { mutate: track } = useUpdateTracking();
  const { mutate: remove, isPending: isDeleting } = useDeleteManual();

  const [editing, setEditing] = useState<Application | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Application | null>(null);
  const [commentApp, setCommentApp] = useState<Application | null>(null);
  const [linking, setLinking] = useState(false);
  const { mutate: unlink, isPending: isUnlinking } = useUnlinkManual();

  // Only the member following them ticks, as on Applicants.
  const canTrack = useCallback((a: Application) => !linked && a.assignedMember?.id === user?.id, [linked, user?.id]);
  const onTrack = useCallback((id: string, changes: Partial<ApplicationTracking>) => track({ id, changes }), [track]);

  const columns = useMemo(
    () => [
      col.accessor('fullName', {
        header: 'Full Name',
        cell: ({ row }) => (
          <div className="flex w-full justify-center">
            <CommentCorner count={row.original.commentCount} />
            <TruncatedText value={row.original.fullName} className="text-sm font-semibold truncate max-w-44 block" />
          </div>
        ),
        meta: { sticky: 'left', minWidth: 200 },
      }),
      col.display({
        id: 'member',
        header: 'Member',
        cell: ({ row }) => (
          <MemberCell app={row.original} members={members} canAssign={manages && !linked} onAssign={(m) => assign({ id: row.original.id, memberId: m })} />
        ),
        meta: { minWidth: 190 },
      }),
      ...(linked
        ? [
            col.display({
              id: 'linkedTo',
              header: 'Linked to (EXPA)',
              cell: ({ row }) => <SoftBadge tone="bd">{row.original.linkedTo?.fullName ?? '—'}</SoftBadge>,
              meta: { minWidth: 190 },
            }),
          ]
        : []),
      col.accessor('phone', { header: 'Phone', cell: (i) => <span className="text-xs whitespace-nowrap tabular-nums">{i.getValue() ?? '—'}</span>, meta: { minWidth: 140 } }),
      col.accessor('email', { header: 'Email', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
      col.accessor('cvUrl', { id: 'cv', header: 'CV', cell: (i) => <CvLink url={i.getValue()} />, meta: { minWidth: 110 } }),
      col.accessor('homeLc', { header: 'IR Group (LC)', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-40 block" />, meta: { minWidth: 170 } }),
      col.accessor('opportunityTitle', { id: 'opportunity', header: 'Opportunity', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
      col.accessor('product', { header: 'Product', cell: (i) => <ProductBadge product={i.getValue()} />, meta: { minWidth: 90 } }),
      col.accessor('appliedAt', { header: 'Added on', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 120 } }),
      ...flags.map((f) =>
        col.display({
          id: f.key,
          header: f.label,
          cell: ({ row }) => (
            <ToggleCell label={f.label} value={row.original.tracking[f.key]} disabled={!canTrack(row.original)} onChange={(v) => onTrack(row.original.id, { [f.key]: v })} />
          ),
          meta: { minWidth: f.label.length > 14 ? 170 : 130 },
        }),
      ),
      col.display({
        id: 'notes',
        header: 'Notes',
        cell: ({ row }) =>
          canTrack(row.original) ? (
            <div className="w-full max-w-56 mx-auto">
              <EditableTextCell id={row.original.id} field="notes" value={row.original.tracking.notes} isPending={false} multiline truncate placeholder="Add note…" onUpdate={(_i, _f, v) => onTrack(row.original.id, { notes: v })} />
            </div>
          ) : (
            <TruncatedText value={row.original.tracking.notes} />
          ),
        meta: { minWidth: 230 },
      }),
      col.display({
        id: 'comments',
        header: 'Comments',
        cell: ({ row }) => <CommentsLink count={row.original.commentCount} onClick={() => setCommentApp(row.original)} />,
        meta: { minWidth: 130 },
      }),
      ...(linked
        ? [
            col.display({
              id: 'actions',
              header: 'Actions',
              cell: ({ row }) =>
                row.original.linkedTo ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs"
                    disabled={isUnlinking}
                    onClick={() => unlink(row.original.linkedTo!.id)}
                  >
                    <Unlink size={13} /> Unlink
                  </Button>
                ) : null,
              meta: { minWidth: 110 },
            }),
          ]
        : []),
      ...(manages && !linked
        ? [
            col.display({
              id: 'actions',
              header: 'Actions',
              cell: ({ row }) => (
                <span className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => setEditing(row.original)}>
                    <Pencil size={14} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" title="Delete" onClick={() => setDeleting(row.original)}>
                    <Trash2 size={14} />
                  </Button>
                </span>
              ),
              meta: { minWidth: 100 },
            }),
          ]
        : []),
    ],
    [members, manages, linked, flags, canTrack, onTrack, assign, unlink, isUnlinking],
  );

  const groups: BandGroup[] = [
    { label: 'Applicant', tone: 1, columnIds: ['fullName', 'member', 'linkedTo'] },
    { label: 'Contact', tone: 3, columnIds: ['phone', 'email', 'cv'] },
    { label: 'Opportunity', tone: 2, columnIds: ['homeLc', 'opportunity', 'product', 'appliedAt'] },
    { label: 'Tracking', tone: 4, columnIds: [...flags.map((f) => f.key), 'notes'] },
    { label: 'Comments', tone: 2, columnIds: ['comments', 'actions'] },
  ];

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Manual Applicants"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — the offline process, until they apply on EXPA`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-1.5" onClick={() => setLinking(true)}>
              <Link2 size={15} /> Link applicant
            </Button>
            {manages && (
              <Button onClick={() => setAdding(true)} className="gap-1.5">
                <Plus size={16} /> Add applicant
              </Button>
            )}
          </div>
        }
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60 flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="tablist">
          {([
            [false, 'Waiting to apply'],
            [true, 'Linked'],
          ] as const).map(([value, label]) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={linked === value}
              onClick={() => {
                setLinked(value);
                setPage(1);
              }}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                linked === value ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex-1 min-w-60">
          <FilterBar idPrefix="manual" search={searchInput} onSearchChange={setSearchInput} placeholder="Search by name, phone or email…" />
        </div>
      </div>

      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <BandedTable
          rows={rows}
          columns={columns}
          groups={groups}
          isLoading={isLoading}
          getRowId={(a) => a.id}
          emptyMessage={linked ? 'Nobody linked yet.' : manages ? 'No manual applicants yet. Add the first one.' : 'No manual applicants yet.'}
        />
      </div>

      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">{linked ? 'Nobody linked yet.' : 'No manual applicants yet.'}</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((a) => (
              <MobileCard
                key={a.id}
                fullName={a.fullName}
                subline={<span className="inline-flex items-center gap-1.5"><ProductBadge product={a.product} /> · added <DateCell value={a.appliedAt} /></span>}
                headerRight={linked ? <SoftBadge tone="bd">Linked</SoftBadge> : <SoftBadge tone="bd">Offline</SoftBadge>}
                footer={
                  <div className="flex items-center justify-between gap-2">
                    <MemberCell app={a} members={members} canAssign={manages && !linked} onAssign={(m) => assign({ id: a.id, memberId: m })} />
                    <CommentsLink count={a.commentCount} onClick={() => setCommentApp(a)} />
                  </div>
                }
              >
                <CardSection label="Tracking">
                  {flags.map((f) => (
                    <CardInfoRow key={f.key} label={f.label} value={<ToggleCell label={f.label} value={a.tracking[f.key]} disabled={!canTrack(a)} onChange={(v) => onTrack(a.id, { [f.key]: v })} />} />
                  ))}
                  <CardBlockRow label="Notes" value={a.tracking.notes} />
                </CardSection>
                <CardSection label="Applicant">
                  {linked && <CardInfoRow label="Linked to" value={a.linkedTo?.fullName} />}
                  <CardInfoRow label="Phone" value={a.phone} copyValue={a.phone} />
                  <CardInfoRow label="Email" value={a.email} copyValue={a.email} />
                  <CardInfoRow label="CV" value={a.cvUrl ? <CvLink url={a.cvUrl} /> : null} />
                  <CardInfoRow label="IR Group" value={a.homeLc} />
                  <CardInfoRow label="Opportunity" value={a.opportunityTitle} />
                </CardSection>
                {linked && a.linkedTo && (
                  <div className="flex justify-end pb-2">
                    <Button variant="outline" size="sm" className="h-8 gap-1" disabled={isUnlinking} onClick={() => unlink(a.linkedTo!.id)}>
                      <Unlink size={13} /> Unlink
                    </Button>
                  </div>
                )}
                {manages && !linked && (
                  <div className="flex justify-end gap-2 pb-2">
                    <Button variant="outline" size="sm" className="h-8 gap-1" onClick={() => setEditing(a)}><Pencil size={13} /> Edit</Button>
                    <Button variant="outline" size="sm" className="h-8 gap-1 text-destructive" onClick={() => setDeleting(a)}><Trash2 size={13} /> Delete</Button>
                  </div>
                )}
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

      {(adding || editing) && (
        <ManualApplicantDialog
          key={editing?.id ?? 'new'}
          code={code}
          open
          editing={editing}
          members={members}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
        />
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {deleting?.fullName}?</DialogTitle>
            <DialogDescription>
              Their tracking and comments go with them. If they have applied on EXPA, link them from Applicants
              instead — that keeps everything.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={isDeleting}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={() => deleting && remove(deleting.id, { onSuccess: () => setDeleting(null) })}
            >
              {isDeleting && <Loader2 className="animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {linking && <LinkDialog code={code} open onClose={() => setLinking(false)} />}
      <ApplicationComments app={commentApp} onClose={() => setCommentApp(null)} />
    </div>
  );
}
