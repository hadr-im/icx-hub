/*
  The applicants grid and its phone cards, shared by Applicants (the whole
  department, tracking read-only) and My Applicants (the member's own,
  tracking editable). Columns follow the old sheet, then the Tracking band:

    both products   Contacted · Process Group · Moral Interview · Notes
    GT only         Technical Interview · Task
    GV only         Introduction Video
*/

import { useMemo } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, ClipboardCheck, Mail, Phone, Target, User } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { BandedTable, type BandGroup } from '@/components/ui/banded-table';
import { TruncatedText } from '@/components/crm/cells/TruncatedText';
import { DateCell } from '@/components/crm/cells/DateCell';
import { EditableTextCell } from '@/components/crm/cells/EditableTextCell';
import { ToggleCell } from '@/components/crm/cells/LeadCells';
import { MobileCard, CardBlockRow, CardInfoRow, CardSection } from '@/components/crm/MobileCard';
import { CvLink, ExpaLink, MemberCommittee, ProductBadge, StatusPill } from './ApplicationBits';
import { MemberCell, type Member } from './MemberCell';
import { CommentCorner, CommentsLink } from '@/components/comments/CommentMarks';
import type { Application, ApplicationTracking } from '@/types/application';

type Flag = Exclude<keyof ApplicationTracking, 'notes'>;

const FLAGS: { key: Flag; label: string; only?: 'GV' | 'GT' }[] = [
  { key: 'contacted', label: 'Contacted' },
  { key: 'processGroup', label: 'Process Group' },
  { key: 'moralInterview', label: 'Moral Interview' },
  { key: 'technicalInterview', label: 'Technical Interview', only: 'GT' },
  { key: 'task', label: 'Task', only: 'GT' },
  { key: 'introVideo', label: 'Introduction Video', only: 'GV' },
];

function flagsFor(code: 'IGV' | 'IGT') {
  return FLAGS.filter((f) => !f.only || f.only === (code === 'IGV' ? 'GV' : 'GT'));
}

export interface ApplicantTableProps {
  code: 'IGV' | 'IGT';
  rows: Application[];
  isLoading: boolean;
  emptyMessage: string;
  // My Applicants: every row is the caller's, so no Member column, and the
  // tracking is theirs to tick.
  mine?: boolean;
  members?: Member[];
  canAssign?: boolean;
  onAssign?: (id: string, memberId: string | null) => void;
  onTrack?: (id: string, changes: Partial<ApplicationTracking>) => void;
  // Who is looking: their own assigned rows are tickable on Applicants too.
  currentUserId?: string;
  onComment?: (app: Application) => void;
}

const col = createColumnHelper<Application>();

export function ApplicantTable(props: ApplicantTableProps) {
  const { code, rows, isLoading, emptyMessage, mine = false, members = [], canAssign = false, onAssign, onTrack, currentUserId, onComment } = props;
  const flags = useMemo(() => flagsFor(code), [code]);
  // Only the assigned member ticks; everyone else gets the not-allowed cursor.
  const canTrack = (a: Application) => mine || (!!currentUserId && a.assignedMember?.id === currentUserId);

  const columns = useMemo(
    () => [
      col.accessor('personId', { header: 'ID', cell: (i) => <ExpaLink id={i.getValue()} kind="people" />, meta: { sticky: 'left', minWidth: 90 } }),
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
      ...(mine
        ? []
        : [
            col.display({
              id: 'member',
              header: 'Member',
              cell: ({ row }) => (
                <MemberCell app={row.original} members={members} canAssign={canAssign} onAssign={(m) => onAssign?.(row.original.id, m)} />
              ),
              meta: { minWidth: 190 },
            }),
          ]),
      col.accessor('homeLc', { header: 'Home LC', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-40 block" />, meta: { minWidth: 170 } }),
      col.display({ id: 'homeMc', header: 'Home MC', cell: ({ row }) => <MemberCommittee name={row.original.homeMc} country={row.original.homeMcCountry} />, meta: { minWidth: 160 } }),
      col.accessor('email', { header: 'Email', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
      col.accessor('phone', { header: 'Phone', cell: (i) => <span className="text-xs whitespace-nowrap tabular-nums">{i.getValue() ?? '—'}</span>, meta: { minWidth: 140 } }),
      col.accessor('cvUrl', { id: 'cv', header: 'CV', cell: (i) => <CvLink url={i.getValue()} />, meta: { minWidth: 110 } }),
      col.accessor('opportunityId', { header: 'Opp-id', cell: (i) => <ExpaLink id={i.getValue()} kind="opportunities" />, meta: { minWidth: 100 } }),
      col.accessor('opportunityTitle', { id: 'opportunity', header: 'Opportunity', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
      col.accessor('organisation', { header: 'Opportunity Provider', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
      col.accessor('product', { header: 'Product', cell: (i) => <ProductBadge product={i.getValue()} />, meta: { minWidth: 90 } }),
      col.accessor('backgrounds', { header: 'Backgrounds', cell: (i) => <TruncatedText value={i.getValue().join(', ') || null} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
      col.accessor('appliedAt', { header: 'Applied At', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 120 } }),
      col.accessor('experienceEndDate', { header: 'Experience end date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 160 } }),
      col.accessor('experienceStartDate', { header: 'Experience start date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 170 } }),
      col.accessor('status', { header: 'Status', cell: (i) => <StatusPill status={i.getValue()} />, meta: { minWidth: 150 } }),
      ...flags.map((f) =>
        col.display({
          id: f.key,
          header: f.label,
          cell: ({ row }) => (
            <ToggleCell
              label={f.label}
              value={row.original.tracking[f.key]}
              disabled={!canTrack(row.original)}
              onChange={(v) => onTrack?.(row.original.id, { [f.key]: v })}
            />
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
              <EditableTextCell
                id={row.original.id}
                field="notes"
                value={row.original.tracking.notes}
                isPending={false}
                multiline
                truncate
                placeholder="Add note…"
                onUpdate={(_i, _f, v) => onTrack?.(row.original.id, { notes: v })}
              />
            </div>
          ) : (
            <TruncatedText value={row.original.tracking.notes} />
          ),
        meta: { minWidth: 230 },
      }),
      col.display({
        id: 'comments',
        header: 'Comments',
        cell: ({ row }) => <CommentsLink count={row.original.commentCount} onClick={() => onComment?.(row.original)} />,
        meta: { minWidth: 130 },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mine, members, canAssign, onAssign, onTrack, onComment, currentUserId, flags],
  );

  const groups: BandGroup[] = [
    { label: 'Applicant', tone: 1, columnIds: ['personId', 'fullName', 'member', 'homeLc', 'homeMc'] },
    { label: 'Contact', tone: 3, columnIds: ['email', 'phone', 'cv'] },
    { label: 'Opportunity', tone: 2, columnIds: ['opportunityId', 'opportunity', 'organisation', 'product'] },
    { label: 'Backgrounds', tone: 4, columnIds: ['backgrounds'] },
    { label: 'Dates', tone: 5, columnIds: ['appliedAt', 'experienceEndDate', 'experienceStartDate'] },
    { label: 'Status', tone: 1, columnIds: ['status'] },
    { label: 'Tracking', tone: 4, columnIds: [...flags.map((f) => f.key), 'notes'] },
    { label: 'Comments', tone: 2, columnIds: ['comments'] },
  ];

  return <BandedTable rows={rows} columns={columns} groups={groups} isLoading={isLoading} getRowId={(a) => a.id} emptyMessage={emptyMessage} />;
}

export function ApplicantCards(props: ApplicantTableProps) {
  const { code, rows, isLoading, emptyMessage, mine = false, members = [], canAssign = false, onAssign, onTrack, currentUserId, onComment } = props;
  const flags = flagsFor(code);
  const canTrack = (a: Application) => mine || (!!currentUserId && a.assignedMember?.id === currentUserId);

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>;
  }
  if (rows.length === 0) return <p className="py-16 text-center text-sm text-muted-foreground">{emptyMessage}</p>;

  return (
    <ul className="space-y-3">
      {rows.map((a) => (
        <MobileCard
          key={a.id}
          fullName={a.fullName}
          subline={<span className="inline-flex items-center gap-1.5"><ProductBadge product={a.product} /> · <DateCell value={a.appliedAt} /></span>}
          headerRight={<StatusPill status={a.status} />}
          footer={
            <div className="flex items-center justify-between gap-2">
              {mine ? <span /> : <MemberCell app={a} members={members} canAssign={canAssign} onAssign={(m) => onAssign?.(a.id, m)} />}
              <CommentsLink count={a.commentCount} onClick={() => onComment?.(a)} />
            </div>
          }
        >
          <CardSection label="Tracking" icon={ClipboardCheck}>
            {flags.map((f) => (
              <CardInfoRow
                key={f.key}
                label={f.label}
                value={<ToggleCell label={f.label} value={a.tracking[f.key]} disabled={!canTrack(a)} onChange={(v) => onTrack?.(a.id, { [f.key]: v })} />}
              />
            ))}
            <CardBlockRow
              label="Notes"
              value={
                canTrack(a) ? (
                  <EditableTextCell id={a.id} field="notes" value={a.tracking.notes} isPending={false} multiline placeholder="Add note…" onUpdate={(_i, _f, v) => onTrack?.(a.id, { notes: v })} />
                ) : (
                  a.tracking.notes
                )
              }
            />
          </CardSection>
          <CardSection label="Applicant" icon={User}>
            <CardInfoRow label="EP ID" value={<ExpaLink id={a.personId} kind="people" />} copyValue={a.personId} />
            <CardInfoRow label="Home LC" value={a.homeLc} />
            <CardInfoRow label="Home MC" value={<MemberCommittee name={a.homeMc} country={a.homeMcCountry} />} />
            <CardInfoRow label="Email" icon={Mail} value={a.email} copyValue={a.email} />
            <CardInfoRow label="Phone" icon={Phone} value={a.phone} copyValue={a.phone} />
            <CardInfoRow label="CV" value={a.cvUrl ? <CvLink url={a.cvUrl} /> : null} />
          </CardSection>
          <CardSection label="Opportunity" icon={Target}>
            <CardInfoRow label="Opportunity" value={a.opportunityTitle} />
            <CardInfoRow label="Provider" value={a.organisation} />
            <CardInfoRow label="Opp-id" value={<ExpaLink id={a.opportunityId} kind="opportunities" />} />
            <CardInfoRow label="Backgrounds" value={a.backgrounds.join(', ') || null} />
          </CardSection>
          <CardSection label="Dates" icon={CalendarDays}>
            <CardInfoRow label="Experience start" value={a.experienceStartDate ? <DateCell value={a.experienceStartDate} /> : null} />
            <CardInfoRow label="Experience end" value={a.experienceEndDate ? <DateCell value={a.experienceEndDate} /> : null} />
          </CardSection>
        </MobileCard>
      ))}
    </ul>
  );
}
