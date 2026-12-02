// LeadCardList — the CRM on a phone (spec §12): the outgoing app's
// expandable cards, with the same cells the table uses so every rule holds
// on both.

import { Briefcase, CalendarDays, Lock, PhoneCall, Target, Trash2, UserRound } from 'lucide-react';
import { CommentsLink } from '@/components/comments/CommentMarks';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import type { LeadSelection } from './leadSelection';
import { SoftBadge } from '@/components/ui/soft-badge';
import { MobileCard, CardBlockRow, CardInfoRow, CardSection } from './MobileCard';
import { DateCell } from './cells/DateCell';
import { EditableTextCell } from './cells/EditableTextCell';
import {
  AddressCell,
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
  labelOf,
  toneOf,
} from '@/lib/leadOptions';
import { OwnerCell, type LeadTableHandlers } from './LeadTable';
import type { Lead, LeadProduct } from '@/types/lead';

interface LeadCardListProps extends LeadTableHandlers {
  leads: Lead[];
  isLoading: boolean;
  showProduct: boolean;
  emptyMessage?: string;
  // A leaver's Team CRM: a tick box per card, for bulk reassigning.
  selection?: LeadSelection;
}

export function LeadCardList({ leads, isLoading, emptyMessage = 'No leads yet. Add your first one.', selection, ...rest }: LeadCardListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card px-4 py-3 flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-16 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (leads.length === 0) {
    return <p className="py-16 text-center text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-3">
      {leads.map((lead) => (
        <LeadCard key={lead.id} lead={lead} selection={selection} {...rest} />
      ))}
    </ul>
  );
}

function LeadCard({
  lead,
  showProduct,
  onUpdate,
  onRename,
  onValidate,
  onCommentClick,
  onCloseWon,
  onReassign,
  onDelete,
  onCheckContacts,
  selection,
}: { lead: Lead; showProduct: boolean; selection?: LeadSelection } & LeadTableHandlers) {
  const canEdit = lead.permissions.canEdit;
  const canTrack = canEdit && lead.trackingOpen;

  return (
    <MobileCard
      fullName={lead.customerName}
      subline={
        <span className="inline-flex items-center gap-1.5">
          {labelOf(LEAD_FIELDS, lead.field)}
          {showProduct && lead.product && (
            <ProductPill product={lead.product} label={labelOf(IGT_PRODUCTS, lead.product as 'GTA') ?? lead.product} />
          )}
          <span>·</span>
          <DateCell value={lead.createdAt} />
        </span>
      }
      headerRight={
        // Validation (Waiting / Validated) sits by the status, at the top.
        <span className="flex items-center gap-1.5">
          {lead.needsValidation && (
            <ValidationCell
              validated={lead.validated}
              validatedBy={lead.validatedBy}
              validatedAt={lead.validatedAt}
              canValidate={lead.permissions.canValidate}
              onChange={(v) => onValidate(lead, v)}
            />
          )}
          <SoftBadge tone={toneOf(LEAD_STATUSES, lead.status)}>{labelOf(LEAD_STATUSES, lead.status)}</SoftBadge>
        </span>
      }
      footer={
        <div className="flex items-center justify-end gap-3">
          {selection && (
            <label className="mr-auto inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Checkbox
                checked={selection.selectedIds.includes(lead.id)}
                onCheckedChange={(c) =>
                  selection.setSelectedIds((prev) => (c ? [...prev, lead.id] : prev.filter((x) => x !== lead.id)))
                }
                aria-label={`Select ${lead.customerName}`}
              />
              Select
            </label>
          )}
          {lead.owner.isDisabled && <OwnerCell lead={lead} onReassign={onReassign} />}
          {lead.permissions.canDelete && (
            <button
              type="button"
              onClick={() => onDelete(lead)}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              <Trash2 size={13} /> Delete
            </button>
          )}
          <CommentsLink count={lead.commentCount} onClick={() => onCommentClick(lead)} />
        </div>
      }
    >
      {!canEdit && (
        <CardSection label="Member" icon={UserRound}>
          <CardInfoRow label="Owner" value={lead.owner.fullName} />
        </CardSection>
      )}
      <CardSection label="Customer data" icon={Briefcase}>
        {canEdit && (
          <CardInfoRow
            label="Name"
            value={
              <EditableTextCell
                id={lead.id}
                field="customerName"
                value={lead.customerName}
                isPending={false}
                onUpdate={(_i, _f, v) => { if (v && v !== lead.customerName) onRename(lead, v); }}
              />
            }
          />
        )}
        <CardInfoRow
          label="Field"
          value={
            <PillSelectCell
              value={lead.field}
              options={LEAD_FIELDS}
              placeholder="set field"
              plain
              clearable={false}
              disabled={!canEdit}
              onChange={(v) => v && onUpdate(lead, { field: v as Lead['field'] })}
            />
          }
        />
        {showProduct && canEdit && (
          <CardInfoRow
            label="Product"
            value={
              <PillSelectCell
                value={lead.product}
                options={IGT_PRODUCTS}
                placeholder="set product"
                clearable={false}
                renderOption={(o) => <ProductPill product={o.value as LeadProduct} label={o.label} />}
                onChange={(v) => v && onUpdate(lead, { product: v as LeadProduct })}
              />
            }
          />
        )}
        <CardInfoRow
          label="Address"
          value={<AddressCell value={lead.address} disabled={!canEdit} onChange={(address) => onUpdate(lead, { address })} />}
        />
        <ContactRows
          label="Phones"
          kind="phone"
          values={lead.phones}
          disabled={!canEdit}
          onChange={(phones) => onUpdate(lead, { phones })}
          checkShared={(v) => onCheckContacts(lead, 'phone', v)}
        />
        <ContactRows
          label="Emails"
          kind="email"
          values={lead.emails}
          disabled={!canEdit}
          onChange={(emails) => onUpdate(lead, { emails })}
          checkShared={(v) => onCheckContacts(lead, 'email', v)}
        />
      </CardSection>

      {!lead.trackingOpen && (
        <p className="my-1 flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-[11px] text-muted-foreground">
          <Lock size={11} /> Tracking unlocks once BD, your VP or the LCP validates this lead.
        </p>
      )}

      <div className={lead.trackingOpen ? '' : 'opacity-45 pointer-events-none select-none'}>
        <CardSection label="Sales" icon={PhoneCall}>
          <CardInfoRow
            label="Status"
            value={
              <PillSelectCell
                value={lead.status}
                options={LEAD_STATUSES}
                placeholder="set status"
                clearable={false}
                disabled={!canTrack}
                onChange={(v) => v && onUpdate(lead, { status: v as Lead['status'] })}
              />
            }
          />
          <CardInfoRow label="First contact" value={lead.firstContactAt ? <DateCell value={lead.firstContactAt} /> : null} />
          <CardInfoRow
            label="Cold call"
            value={<ToggleCell label="Cold call" oneWay value={lead.coldCall} disabled={!canTrack} onChange={(v) => onUpdate(lead, { coldCall: v })} />}
          />
          <CardInfoRow
            label="Cold email"
            value={<ToggleCell label="Cold email" value={lead.coldEmail} disabled={!canTrack} onChange={(v) => onUpdate(lead, { coldEmail: v })} />}
          />
          <CardInfoRow
            label="Contacted via LinkedIn"
            value={<ToggleCell label="LinkedIn" value={lead.linkedin} disabled={!canTrack} onChange={(v) => onUpdate(lead, { linkedin: v })} />}
          />
        </CardSection>

        <CardSection label="Meetings" icon={CalendarDays}>
          <CardInfoRow
            label="Dates"
            value={<MeetingDatesCell dates={lead.meetingDates} disabled={!canTrack} onChange={(meetingDates) => onUpdate(lead, { meetingDates })} />}
          />
          <CardInfoRow label="Number of meetings" value={lead.meetingsCount || null} />
          <CardBlockRow
            label="Output"
            value={
              canTrack ? (
                <EditableTextCell
                  id={lead.id}
                  field="meetingsOutput"
                  value={lead.meetingsOutput}
                  isPending={false}
                  multiline
                  placeholder="Add output…"
                  onUpdate={(_i, _f, v) => onUpdate(lead, { meetingsOutput: v })}
                />
              ) : (
                lead.meetingsOutput
              )
            }
          />
        </CardSection>

        <CardSection label="Notes & closing" icon={Target}>
          <CardInfoRow
            label="Important note"
            value={
              <PillSelectCell
                value={lead.importantNote}
                options={IMPORTANT_NOTES}
                placeholder="set note"
                disabled={!canTrack}
                onChange={(v) => onUpdate(lead, { importantNote: v as Lead['importantNote'] })}
              />
            }
          />
          <CardBlockRow
            label="Notes"
            value={
              canTrack ? (
                <EditableTextCell
                  id={lead.id}
                  field="notes"
                  value={lead.notes}
                  isPending={false}
                  multiline
                  placeholder="Add note…"
                  onUpdate={(_i, _f, v) => onUpdate(lead, { notes: v })}
                />
              ) : (
                lead.notes
              )
            }
          />
          <CardInfoRow
            label="Closing status"
            value={
              <PillSelectCell
                value={lead.closingStatus}
                options={CLOSING_STATUSES}
                placeholder="set closing"
                disabled={!canTrack}
                onChange={(v) => {
                  if (v === 'CLOSED_WON' && !lead.openings) onCloseWon(lead);
                  else onUpdate(lead, { closingStatus: v as Lead['closingStatus'] });
                }}
              />
            }
          />
          <CardInfoRow label="Closing date" value={lead.closingDate ? <DateCell value={lead.closingDate} /> : null} />
          <CardInfoRow
            label="Number of openings"
            value={
              <OpeningsCell
                value={lead.openings}
                disabled={!canTrack}
                required={lead.closingStatus === 'CLOSED_WON'}
                onChange={(openings) => onUpdate(lead, { openings })}
              />
            }
          />
        </CardSection>
      </div>
    </MobileCard>
  );
}

/*
  Every phone or email on its own row with its own copy button, the label on
  the first. Tapping any of them edits the whole list.
*/
function ContactRows({
  label,
  kind,
  values,
  disabled,
  onChange,
  checkShared,
}: {
  label: string;
  kind: 'phone' | 'email';
  values: string[];
  disabled: boolean;
  onChange: (values: string[]) => void;
  checkShared: (values: string[]) => Promise<string[]>;
}) {
  if (!values.length) {
    return (
      <CardInfoRow
        label={label}
        value={<MultiValueCell kind={kind} values={values} disabled={disabled} onChange={onChange} checkShared={checkShared} />}
      />
    );
  }
  return (
    <>
      {values.map((v, i) => (
        <CardInfoRow
          key={i}
          label={i === 0 ? label : ''}
          copyValue={v}
          // The next number sits under the first, no divider between them.
          className={i > 0 ? 'border-t-0! pt-0' : undefined}
          value={<MultiValueCell kind={kind} values={values} only={i} disabled={disabled} onChange={onChange} checkShared={checkShared} />}
        />
      ))}
    </>
  );
}
