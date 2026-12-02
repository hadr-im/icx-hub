// LeadTable: the desktop CRM grid (spec §7.1, §12).
// - Member Name and Customer Name are frozen on the left
// - Columns sit under the sheet's header bands
// - Identity cells edit whenever the viewer owns the lead; tracking cells
//   only once it is validated, and show dimmed with a lock until then

import { CommentCorner, CommentsLink } from '@/components/comments/CommentMarks';
import { Checkbox } from '@/components/ui/checkbox';
import type { LeadSelection } from './leadSelection';
import { useMemo } from 'react';
import { Trash2, UserRoundCog } from 'lucide-react';
import { SoftBadge } from '@/components/ui/soft-badge';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { BAND_CLASS, bandStyle, TABLE_CONTAINER_CLASS, type BandTone } from '@/components/ui/data-table';
import { EditableTextCell } from './cells/EditableTextCell';
import { TruncatedText } from './cells/TruncatedText';
import {
  AddressCell,
  AutoDateCell,
  CountCell,
  Locked,
  MeetingDatesCell,
  MultiValueCell,
  OpeningsCell,
  PillSelectCell,
  ProductPill,
  ToggleCell,
  ValidationCell,
} from './cells/LeadCells';
import {
  CLOSING_STATUSES,
  IGT_PRODUCTS,
  IMPORTANT_NOTES,
  LEAD_FIELDS,
  LEAD_STATUSES,
} from '@/lib/leadOptions';
import type { Lead, UpdateLeadPayload, LeadProduct } from '@/types/lead';

export interface LeadTableHandlers {
  onUpdate: (lead: Lead, payload: UpdateLeadPayload) => void;
  // Renames go through the similar-name check first (spec §7.5).
  onRename: (lead: Lead, name: string) => void;
  onValidate: (lead: Lead, validated: boolean) => void;
  onCommentClick: (lead: Lead) => void;
  // Closed won needs the number of openings before it can be saved (spec §7.2).
  onCloseWon: (lead: Lead) => void;
  // Owner has left: hand the lead to someone else (spec §7.6).
  onReassign: (lead: Lead) => void;
  // Wrong department: the owner deletes it while unvalidated (spec §7.6).
  onDelete: (lead: Lead) => void;
  // Other leads already holding these phones/emails, as warning lines (spec §7.5).
  onCheckContacts: (lead: Lead, kind: 'phone' | 'email', values: string[]) => Promise<string[]>;
}

interface LeadTableProps extends LeadTableHandlers {
  leads: Lead[];
  isLoading: boolean;
  /** The IGT CRM's extra column (spec §7.1, 5b). */
  // Off for a VP's own CRM: their leads skip validation.
  showValidation?: boolean;
  showProduct: boolean;
  /*
    Member Name. Only where leads of several people are mixed (BD's review
    pages); My CRM and Team CRM already say whose leads they are.
  */
  showOwner?: boolean;
  emptyMessage?: string;
  // A leaver's Team CRM: a tick box per lead, for bulk reassigning.
  selection?: LeadSelection;
}

// ─── Bands ─────────────────────────────────────────────────────────────────

interface ColumnGroup {
  label: string;
  tone: BandTone;
  columnIds: string[];
  sticky?: boolean;
}

// The sheet's groups, in the sheet's order (spec §12).
const COLUMN_GROUPS: ColumnGroup[] = [
  { label: '', tone: 2, columnIds: ['select'], sticky: true },
  { label: 'Member Data', tone: 1, columnIds: ['member'], sticky: true },
  { label: 'Customer', tone: 2, columnIds: ['customerName'], sticky: true },
  { label: 'Sales', tone: 3, columnIds: ['validated', 'status'] },
  { label: 'Customer Data', tone: 1, columnIds: ['field', 'product', 'address', 'phones', 'emails'] },
  { label: 'First Contact', tone: 2, columnIds: ['firstContactAt'] },
  { label: 'Virtual Sales', tone: 4, columnIds: ['coldCall', 'coldEmail', 'linkedin'] },
  { label: 'Meetings', tone: 3, columnIds: ['meetingDates', 'meetingsOutput', 'meetingsCount'] },
  { label: 'Notes', tone: 5, columnIds: ['importantNote', 'notes'] },
  { label: 'Closing', tone: 2, columnIds: ['closingDate', 'closingStatus', 'openings'] },
  { label: 'Comments', tone: 4, columnIds: ['comments'] },
];

const MEMBER_WIDTH = 150;
const CUSTOMER_WIDTH = 200;
const SELECT_WIDTH = 48;
const stickyOffsets = (showOwner: boolean, selectable: boolean): Record<string, number> => {
  const start = selectable ? SELECT_WIDTH : 0;
  return {
    ...(selectable ? { select: 0 } : {}),
    ...(showOwner ? { member: start, customerName: start + MEMBER_WIDTH } : { customerName: start }),
  };
};

/*
  The tick column. Reads the selection from the table's meta rather than
  from the columns, so ticking doesn't rebuild every column.
*/
function selectColumn(): ColumnDef<Lead, any> {
  return col.display({
    id: 'select',
    header: ({ table }) => {
      const sel = (table.options.meta as { selection?: LeadSelection } | undefined)?.selection;
      const ids = table.getRowModel().rows.map((r) => r.original.id);
      const all = ids.length > 0 && ids.every((id) => sel?.selectedIds.includes(id));
      return (
        <div className="flex justify-center">
          <Checkbox
            checked={all}
            onCheckedChange={(c) =>
              sel?.setSelectedIds((prev) => (c ? [...new Set([...prev, ...ids])] : prev.filter((id) => !ids.includes(id))))
            }
            aria-label="Select every lead on this page"
          />
        </div>
      );
    },
    cell: ({ row, table }) => {
      const sel = (table.options.meta as { selection?: LeadSelection } | undefined)?.selection;
      const id = row.original.id;
      return (
        <div className="flex justify-center">
          <Checkbox
            checked={!!sel?.selectedIds.includes(id)}
            onCheckedChange={(c) => sel?.setSelectedIds((prev) => (c ? [...prev, id] : prev.filter((x) => x !== id)))}
            aria-label={`Select ${row.original.customerName}`}
          />
        </div>
      );
    },
    meta: { sticky: 'left', minWidth: SELECT_WIDTH },
  });
}

const col = createColumnHelper<Lead>();

// A tracking cell: live once validated and owned, locked before validation.
function tracking(lead: Lead, node: (editable: boolean) => React.ReactNode) {
  if (!lead.trackingOpen) return <Locked>{node(false)}</Locked>;
  return node(lead.permissions.canEdit);
}

function buildColumns(
  h: LeadTableHandlers,
  showProduct: boolean,
  showOwner: boolean,
  showValidation: boolean,
): ColumnDef<Lead, any>[] {
  const { onUpdate, onRename, onValidate, onCommentClick, onCloseWon, onReassign, onDelete } = h;

  return [
    // ── Frozen ──
    ...(showOwner
      ? [
          col.display({
            id: 'member',
            header: 'Member Name',
            cell: ({ row }) => <OwnerCell lead={row.original} onReassign={onReassign} />,
            meta: { sticky: 'left', minWidth: MEMBER_WIDTH },
          }),
        ]
      : []),
    col.accessor('customerName', {
      id: 'customerName',
      header: 'Customer Name',
      cell: ({ row }) => {
        const lead = row.original;
        const name = lead.permissions.canEdit ? (
          <EditableTextCell
            id={lead.id}
            field="customerName"
            value={lead.customerName}
            isPending={false}
            truncate
            onUpdate={(_id, _f, v) => { if (v && v !== lead.customerName) onRename(lead, v); }}
          />
        ) : (
          <TruncatedText value={lead.customerName} className="text-sm font-semibold truncate max-w-44 block" />
        );
        // The corner anchors to the sticky cell itself, so no positioned wrapper here.
        const corner = <CommentCorner count={lead.commentCount} />;
        if (!lead.permissions.canDelete) return <>{corner}{name}</>;
        return (
          <div className="flex w-full min-w-0 items-center gap-1">
            {corner}
            <div className="min-w-0 flex-1">{name}</div>
            <button
              type="button"
              onClick={() => onDelete(lead)}
              className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
              title="Delete (only while unvalidated)"
              aria-label={`Delete ${lead.customerName}`}
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      },
      meta: { sticky: 'left', minWidth: CUSTOMER_WIDTH },
    }),

    // ── Sales ──
    // A VP's own CRM has nothing to validate, so no column at all.
    ...(showValidation
      ? [
    col.display({
      id: 'validated',
      header: 'Suspect validation',
      cell: ({ row }) => {
        const lead = row.original;
        // A VP's lead among others' (BD, Team CRM): nothing to validate.
        if (!lead.needsValidation) return <span className="text-xs text-muted-foreground">—</span>;
        return (
          <ValidationCell
            validated={lead.validated}
            validatedBy={lead.validatedBy}
            validatedAt={lead.validatedAt}
            canValidate={lead.permissions.canValidate}
            onChange={(v) => onValidate(lead, v)}
          />
        );
      },
      meta: { minWidth: 140 },
    }),
        ]
      : []),
    col.display({
      id: 'status',
      header: 'Status',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <PillSelectCell
            value={row.original.status}
            options={LEAD_STATUSES}
            placeholder="set status"
            clearable={false}
            disabled={!editable}
            onChange={(v) => v && onUpdate(row.original, { status: v as Lead['status'] })}
          />
        )),
      meta: { minWidth: 150 },
    }),

    // ── Customer Data (identity) ──
    col.display({
      id: 'field',
      header: 'Field',
      cell: ({ row }) => (
        <PillSelectCell
          value={row.original.field}
          options={LEAD_FIELDS}
          placeholder="set field"
          plain
          clearable={false}
          disabled={!row.original.permissions.canEdit}
          onChange={(v) => v && onUpdate(row.original, { field: v as Lead['field'] })}
        />
      ),
      meta: { minWidth: 150 },
    }),
    ...(showProduct
      ? [
          col.display({
            id: 'product',
            header: 'Product',
            cell: ({ row }) => (
              <PillSelectCell
                value={row.original.product}
                options={IGT_PRODUCTS}
                placeholder="set product"
                clearable={false}
                renderOption={(o) => <ProductPill product={o.value as LeadProduct} label={o.label} />}
                disabled={!row.original.permissions.canEdit}
                onChange={(v) => v && onUpdate(row.original, { product: v as LeadProduct })}
              />
            ),
            meta: { minWidth: 110 },
          }),
        ]
      : []),
    col.display({
      id: 'address',
      header: 'Address',
      cell: ({ row }) => (
        <AddressCell
          value={row.original.address}
          disabled={!row.original.permissions.canEdit}
          onChange={(v) => onUpdate(row.original, { address: v })}
        />
      ),
      meta: { minWidth: 150 },
    }),
    col.display({
      id: 'phones',
      header: 'Phone Number(s)',
      cell: ({ row }) => (
        <MultiValueCell
          kind="phone"
          values={row.original.phones}
          disabled={!row.original.permissions.canEdit}
          onChange={(phones) => onUpdate(row.original, { phones })}
          checkShared={(v) => h.onCheckContacts(row.original, 'phone', v)}
        />
      ),
      meta: { minWidth: 160 },
    }),
    col.display({
      id: 'emails',
      header: 'Email(s)',
      cell: ({ row }) => (
        <MultiValueCell
          kind="email"
          values={row.original.emails}
          disabled={!row.original.permissions.canEdit}
          onChange={(emails) => onUpdate(row.original, { emails })}
          checkShared={(v) => h.onCheckContacts(row.original, 'email', v)}
        />
      ),
      meta: { minWidth: 190 },
    }),

    // ── First contact (auto) ──
    col.display({
      id: 'firstContactAt',
      header: 'First Contact Date',
      cell: ({ row }) => <AutoDateCell value={row.original.firstContactAt} />,
      meta: { minWidth: 140 },
    }),

    // ── Virtual Sales ──
    col.display({
      id: 'coldCall',
      header: 'Cold Call',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <ToggleCell
            label="Cold call"
            oneWay
            value={row.original.coldCall}
            disabled={!editable}
            onChange={(v) => onUpdate(row.original, { coldCall: v })}
          />
        )),
      meta: { minWidth: 90 },
    }),
    col.display({
      id: 'coldEmail',
      header: 'Cold Email',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <ToggleCell
            label="Cold email"
            value={row.original.coldEmail}
            disabled={!editable}
            onChange={(v) => onUpdate(row.original, { coldEmail: v })}
          />
        )),
      meta: { minWidth: 95 },
    }),
    col.display({
      id: 'linkedin',
      header: 'Contacted via LinkedIn',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <ToggleCell
            label="Contacted via LinkedIn"
            value={row.original.linkedin}
            disabled={!editable}
            onChange={(v) => onUpdate(row.original, { linkedin: v })}
          />
        )),
      meta: { minWidth: 175 },
    }),

    // ── Meetings ──
    col.display({
      id: 'meetingDates',
      header: 'Meeting Dates',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <MeetingDatesCell
            dates={row.original.meetingDates}
            disabled={!editable}
            onChange={(meetingDates) => onUpdate(row.original, { meetingDates })}
          />
        )),
      meta: { minWidth: 150 },
    }),
    col.display({
      id: 'meetingsOutput',
      header: 'Meetings Output',
      cell: ({ row }) =>
        tracking(row.original, (editable) =>
          editable ? (
            <div className="w-full max-w-50 mx-auto">
              <EditableTextCell
                id={row.original.id}
                field="meetingsOutput"
                value={row.original.meetingsOutput}
                isPending={false}
                multiline
                truncate
                placeholder="Add output…"
                onUpdate={(_id, _f, v) => onUpdate(row.original, { meetingsOutput: v })}
              />
            </div>
          ) : (
            <TruncatedText value={row.original.meetingsOutput} />
          ),
        ),
      meta: { minWidth: 200 },
    }),
    col.display({
      id: 'meetingsCount',
      header: 'Nb of Meetings',
      cell: ({ row }) => <CountCell value={row.original.meetingsCount} />,
      meta: { minWidth: 120 },
    }),

    // ── Notes ──
    col.display({
      id: 'importantNote',
      header: 'Important Note',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <PillSelectCell
            value={row.original.importantNote}
            options={IMPORTANT_NOTES}
            placeholder="set note"
            disabled={!editable}
            onChange={(v) => onUpdate(row.original, { importantNote: v as Lead['importantNote'] })}
          />
        )),
      meta: { minWidth: 210 },
    }),
    col.display({
      id: 'notes',
      header: 'Notes',
      cell: ({ row }) =>
        tracking(row.original, (editable) =>
          editable ? (
            <div className="w-full max-w-50 mx-auto">
              <EditableTextCell
                id={row.original.id}
                field="notes"
                value={row.original.notes}
                isPending={false}
                multiline
                truncate
                placeholder="Add note…"
                onUpdate={(_id, _f, v) => onUpdate(row.original, { notes: v })}
              />
            </div>
          ) : (
            <TruncatedText value={row.original.notes} />
          ),
        ),
      meta: { minWidth: 200 },
    }),

    // ── Closing ──
    col.display({
      id: 'closingDate',
      header: 'Closing Date',
      cell: ({ row }) => <AutoDateCell value={row.original.closingDate} />,
      meta: { minWidth: 120 },
    }),
    col.display({
      id: 'closingStatus',
      header: 'Closing Status',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <PillSelectCell
            value={row.original.closingStatus}
            options={CLOSING_STATUSES}
            placeholder="set closing"
            disabled={!editable}
            onChange={(v) => {
              const lead = row.original;
              // Closed won can't be saved without its openings: ask first.
              if (v === 'CLOSED_WON' && !lead.openings) onCloseWon(lead);
              else onUpdate(lead, { closingStatus: v as Lead['closingStatus'] });
            }}
          />
        )),
      meta: { minWidth: 240 },
    }),
    col.display({
      id: 'openings',
      header: 'Nb of Openings',
      cell: ({ row }) =>
        tracking(row.original, (editable) => (
          <OpeningsCell
            value={row.original.openings}
            disabled={!editable}
            required={row.original.closingStatus === 'CLOSED_WON'}
            onChange={(openings) => onUpdate(row.original, { openings })}
          />
        )),
      meta: { minWidth: 120 },
    }),

    // ── Comments ──
    col.display({
      id: 'comments',
      header: 'Comments',
      cell: ({ row }) => {
        const lead = row.original;
        return <CommentsLink count={lead.commentCount} onClick={() => onCommentClick(lead)} />;
      },
      meta: { minWidth: 130 },
    }),
  ];
}

/*
  Who owns the lead. A leaver is marked, and for the department's TL or VP
  the cell offers to hand the lead on (spec §7.6).
*/
export function OwnerCell({ lead, onReassign }: { lead: Lead; onReassign: (lead: Lead) => void }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5">
      <span className="text-xs font-medium whitespace-nowrap truncate max-w-34 block" title={lead.owner.fullName}>
        {lead.owner.fullName}
      </span>
      {lead.owner.isDisabled &&
        (lead.permissions.canReassign ? (
          <button
            type="button"
            onClick={() => onReassign(lead)}
            className="inline-flex items-center gap-1 rounded-sm bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 hover:bg-amber-500/20"
          >
            <UserRoundCog size={11} /> Left · Reassign
          </button>
        ) : (
          <SoftBadge tone="amber" className="text-[10px] px-1.5">Left</SoftBadge>
        ))}
    </div>
  );
}

// ─── Component ─────────────────────────────────────────────────────────────

export function LeadTable({
  leads,
  isLoading,
  showProduct,
  showOwner = false,
  showValidation = true,
  emptyMessage = 'No leads yet. Add your first one.',
  selection,
  onUpdate,
  onRename,
  onValidate,
  onCommentClick,
  onCloseWon,
  onReassign,
  onDelete,
  onCheckContacts,
}: LeadTableProps) {
  const selectable = !!selection;
  const columns = useMemo(
    () => [
      ...(selectable ? [selectColumn()] : []),
      ...buildColumns(
        { onUpdate, onRename, onValidate, onCommentClick, onCloseWon, onReassign, onDelete, onCheckContacts },
        showProduct,
        showOwner,
        showValidation,
      ),
    ],
    [onUpdate, onRename, onValidate, onCommentClick, onCloseWon, onReassign, onDelete, onCheckContacts, showProduct, showOwner, showValidation, selectable],
  );
  const STICKY_OFFSET = stickyOffsets(showOwner, selectable);

  const table = useReactTable({ data: leads, columns, getCoreRowModel: getCoreRowModel(), meta: { selection } });
  const ids = table.getAllLeafColumns().map((c) => c.id);
  const bands = COLUMN_GROUPS.map((g) => ({ ...g, span: g.columnIds.filter((id) => ids.includes(id)).length })).filter(
    (g) => g.span > 0,
  );

  return (
    <Table
      className="w-max min-w-full table-fixed border-separate border-spacing-0"
      containerClassName={TABLE_CONTAINER_CLASS}
    >
      <TableHeader className="sticky top-0 z-40 bg-card">
        <TableRow className="border-b-0">
          {bands.map((g) => {
            const stickyLeft = g.sticky ? STICKY_OFFSET[g.columnIds[0]!] : undefined;
            return (
              <TableHead
                key={g.columnIds[0]}
                colSpan={g.span}
                className={`${BAND_CLASS} border-l border-black/5`}
                style={{
                  ...bandStyle(g.tone),
                  ...(stickyLeft !== undefined ? { position: 'sticky', left: stickyLeft, zIndex: 30 } : {}),
                }}
              >
                {g.label}
              </TableHead>
            );
          })}
        </TableRow>

        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id} className="bg-muted">
            {headerGroup.headers.map((header) => {
              const meta = header.column.columnDef.meta ?? {};
              const isSticky = meta.sticky === 'left';
              return (
                <TableHead
                  key={header.id}
                  style={{
                    minWidth: meta.minWidth ?? 90,
                    width: meta.minWidth ?? 90,
                    ...(isSticky ? { position: 'sticky', left: STICKY_OFFSET[header.id] ?? 0, zIndex: 20 } : {}),
                  }}
                  className="whitespace-nowrap text-center align-middle text-[11px] font-semibold uppercase tracking-wide text-muted-foreground border-r border-b border-border last:border-r-0 bg-muted"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>

      <TableBody>
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <TableRow key={`skel-${i}`}>
              {columns.map((_, ci) => (
                <TableCell key={ci} className="border-r border-border last:border-r-0 py-2">
                  <Skeleton className="h-4 w-full rounded" />
                </TableCell>
              ))}
            </TableRow>
          ))}

        {!isLoading &&
          table.getRowModel().rows.map((row) => {
            // Greyed while tracking is locked (a VP's own leads never are).
            const locked = !row.original.trackingOpen;
            return (
              <TableRow
                key={row.id}
                className={`hover:bg-muted/60 transition-colors group ${locked ? 'bg-muted/35' : ''}`}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta ?? {};
                  const isSticky = meta.sticky === 'left';
                  return (
                    <TableCell
                      key={cell.id}
                      style={{
                        minWidth: meta.minWidth ?? 90,
                        width: meta.minWidth ?? 90,
                        ...(isSticky ? { position: 'sticky', left: STICKY_OFFSET[cell.column.id] ?? 0, zIndex: 10 } : {}),
                      }}
                      className={`border-r last:border-r-0 py-2 text-center align-middle ${
                        isSticky
                          ? 'bg-card group-hover:bg-[color-mix(in_srgb,var(--muted)_60%,var(--card))] transition-colors shadow-[1px_0_0_0_var(--border)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-center w-full h-full">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </div>
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}

        {!isLoading && leads.length === 0 && (
          <TableRow className="hover:bg-transparent border-b-0">
            <TableCell colSpan={columns.length} className="h-40 text-muted-foreground text-sm">
              {/* Pinned to the middle of what is visible, however far the grid is scrolled. */}
              <div className="sticky left-1/2 w-max -translate-x-1/2">{emptyMessage}</div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
