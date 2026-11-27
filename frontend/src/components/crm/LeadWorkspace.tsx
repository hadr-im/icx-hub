/*
  Everything below a CRM page's header and filters: the grid (desktop), the
  cards (mobile), paging, and every dialog an edit can open. My CRM and the
  department CRMs differ only in which leads they load, so they share this
  and the rules behave the same on both.
*/

import { useCallback, useState } from 'react';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { LeadTable, type LeadTableHandlers } from './LeadTable';
import { LeadCardList } from './LeadCardList';
import type { LeadSelection } from './leadSelection';
import { LeadCommentPanel } from './LeadCommentPanel';
import { ClosedWonDialog, DeleteLeadDialog, ReassignDialog, SimilarNameDialog } from './LeadDialogs';
import {
  useDeleteLead,
  useDuplicateCheck,
  useReassignLead,
  useSetValidation,
  useUpdateLead,
} from '@/hooks/useLeads';
import { useAuth } from '@/hooks/useAuth';
import { duplicateFindings } from '@/lib/duplicateWarnings';
import type { Lead, LeadOwner, LeadPage, SimilarLead, UpdateLeadPayload } from '@/types/lead';

interface LeadWorkspaceProps {
  data: LeadPage | undefined;
  isLoading: boolean;
  showProduct: boolean;
  showOwner?: boolean;
  // Off for a VP's own CRM: their leads skip validation.
  showValidation?: boolean;
  // A leaver's Team CRM: tick boxes for bulk reassigning.
  selection?: LeadSelection;
  emptyMessage: string;
  onPageChange: (page: number) => void;
  // Department views: how many leads each owner has, for "move all N".
  owners?: LeadOwner[];
}

export function LeadWorkspace({
  data,
  isLoading,
  showProduct,
  showOwner = false,
  showValidation = true,
  selection,
  emptyMessage,
  onPageChange,
  owners = [],
}: LeadWorkspaceProps) {
  const leads = data?.data ?? [];
  const { user } = useAuth();

  const [commentLead, setCommentLead] = useState<Lead | null>(null);
  const [rename, setRename] = useState<{ lead: Lead; name: string; matches: SimilarLead[] } | null>(null);
  const [closingLead, setClosingLead] = useState<Lead | null>(null);
  const [reassignLead, setReassignLead] = useState<Lead | null>(null);
  const [deleteLead, setDeleteLead] = useState<Lead | null>(null);

  const { mutate: update, isPending: isUpdating } = useUpdateLead();
  const { mutate: setValidation } = useSetValidation();
  const { mutateAsync: checkDuplicates } = useDuplicateCheck();
  const { mutate: reassign, isPending: isReassigning } = useReassignLead();
  const { mutate: remove, isPending: isDeleting } = useDeleteLead();

  const onUpdate = useCallback(
    (lead: Lead, payload: UpdateLeadPayload) => update({ id: lead.id, payload }),
    [update],
  );

  // A rename is checked against every other lead's name first (spec §7.5).
  const onRename = useCallback(
    async (lead: Lead, name: string) => {
      const { similar } = await checkDuplicates({ customerName: name, excludeLeadId: lead.id });
      if (similar.length) setRename({ lead, name, matches: similar });
      else update({ id: lead.id, payload: { customerName: name } });
    },
    [checkDuplicates, update],
  );

  // New phones/emails another lead already has: warning lines, or none.
  const onCheckContacts = useCallback(
    async (lead: Lead, kind: 'phone' | 'email', values: string[]) => {
      const result = await checkDuplicates({
        ...(kind === 'phone' ? { phones: values } : { emails: values }),
        excludeLeadId: lead.id,
      });
      // Contacts alone are never the same lead (that needs the name too).
      return duplicateFindings({ contacts: result.contacts, similar: [] }, user?.id).warnings;
    },
    [checkDuplicates, user?.id],
  );

  const onValidate = useCallback(
    (lead: Lead, validated: boolean) => setValidation({ id: lead.id, validated }),
    [setValidation],
  );

  const handlers: LeadTableHandlers = {
    onUpdate,
    onRename,
    onValidate,
    onCommentClick: setCommentLead,
    onCloseWon: setClosingLead,
    onReassign: setReassignLead,
    onDelete: setDeleteLead,
    onCheckContacts,
  };

  // The comment panel follows the cached lead so its permissions stay fresh.
  const openLead = commentLead ? (leads.find((l) => l.id === commentLead.id) ?? commentLead) : null;

  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 50;
  const leaverCount = reassignLead ? (owners.find((o) => o.id === reassignLead.owner.id)?.leadCount ?? 1) : 0;

  return (
    <>
      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <LeadTable
          leads={leads}
          isLoading={isLoading}
          showProduct={showProduct}
          showOwner={showOwner}
          showValidation={showValidation}
          selection={selection}
          emptyMessage={emptyMessage}
          {...handlers}
        />
      </div>

      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        <LeadCardList
          leads={leads}
          isLoading={isLoading}
          showProduct={showProduct}
          emptyMessage={emptyMessage}
          selection={selection}
          {...handlers}
        />
      </div>

      <PaginationBar
        page={data?.page ?? 1}
        totalPages={Math.max(1, Math.ceil(total / pageSize))}
        total={total}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />

      <LeadCommentPanel lead={openLead} onClose={() => setCommentLead(null)} />

      <SimilarNameDialog
        name={rename?.name ?? null}
        matches={rename?.matches ?? []}
        onCancel={() => setRename(null)}
        onContinue={() => {
          if (rename) update({ id: rename.lead.id, payload: { customerName: rename.name } });
          setRename(null);
        }}
      />

      <ClosedWonDialog
        key={`won-${closingLead?.id ?? 'none'}`}
        customerName={closingLead?.customerName ?? null}
        isPending={isUpdating}
        onCancel={() => setClosingLead(null)}
        onConfirm={(openings) => {
          if (!closingLead) return;
          update(
            { id: closingLead.id, payload: { closingStatus: 'CLOSED_WON', openings } },
            { onSuccess: () => setClosingLead(null) },
          );
        }}
      />

      <ReassignDialog
        key={`reassign-${reassignLead?.id ?? 'none'}`}
        lead={reassignLead}
        otherLeadCount={leaverCount}
        isPending={isReassigning}
        onCancel={() => setReassignLead(null)}
        onConfirm={(toOwnerId, allOfOwner) => {
          if (!reassignLead) return;
          reassign({ id: reassignLead.id, toOwnerId, allOfOwner }, { onSuccess: () => setReassignLead(null) });
        }}
      />

      <DeleteLeadDialog
        lead={deleteLead}
        isPending={isDeleting}
        onCancel={() => setDeleteLead(null)}
        onConfirm={() => {
          if (!deleteLead) return;
          remove(deleteLead.id, { onSuccess: () => setDeleteLead(null) });
        }}
      />
    </>
  );
}
