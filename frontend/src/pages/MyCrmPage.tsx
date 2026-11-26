// MyCrmPage: the daily screen for members, team leaders and VPs of IGV and
// IGT — their own leads (spec §5, §7).
// - Filters bar (debounced search + selects, synced to the URL)
// - "Leads validated" progress in the header
// - Desktop: the wide grid with frozen columns; mobile: expandable cards

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { Button } from '@/components/ui/button';
import { LeadFilters } from '@/components/crm/LeadFilters';
import { LeadTable, type LeadTableHandlers } from '@/components/crm/LeadTable';
import { LeadCardList } from '@/components/crm/LeadCardList';
import { LeadCommentPanel } from '@/components/crm/LeadCommentPanel';
import { AddLeadDialog } from '@/components/crm/AddLeadDialog';
import { ClosedWonDialog, SimilarNameDialog } from '@/components/crm/LeadDialogs';
import { useDuplicateCheck, useMyLeads, useSetValidation, useUpdateLead } from '@/hooks/useLeads';
import { useAuth } from '@/hooks/useAuth';
import { codeFromDepartmentId } from '@/lib/departmentBrand';
import type { Lead, LeadFilters as Filters, SimilarLead, UpdateLeadPayload } from '@/types/lead';

export default function MyCrmPage() {
  const { user } = useAuth();
  const department = codeFromDepartmentId(user?.departmentId) ?? 'IGV';

  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  // A new filter re-scopes the results, so the current page may not exist.
  const changeFilters = useCallback((next: Filters) => {
    setFilters(next);
    setPage(1);
  }, []);

  const { data, isLoading } = useMyLeads(filters, page);
  const leads = data?.data ?? [];

  const [adding, setAdding] = useState(false);
  const [commentLead, setCommentLead] = useState<Lead | null>(null);
  const [rename, setRename] = useState<{ lead: Lead; name: string; matches: SimilarLead[] } | null>(null);
  const [closingLead, setClosingLead] = useState<Lead | null>(null);

  const { mutate: update, isPending: isUpdating } = useUpdateLead();
  const { mutate: setValidation } = useSetValidation();
  const { mutateAsync: checkDuplicates } = useDuplicateCheck();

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
  };

  // The comment panel follows the cached lead so its permissions stay fresh.
  const openLead = commentLead ? (leads.find((l) => l.id === commentLead.id) ?? commentLead) : null;

  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 50;

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="My CRM"
        subtitle="Your sales leads, from first call to closing"
        actions={
          <Button onClick={() => setAdding(true)} className="gap-1.5">
            <Plus size={16} /> Add lead
          </Button>
        }
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <LeadFilters onFiltersChange={changeFilters} />
      </div>

      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <LeadTable leads={leads} isLoading={isLoading} showProduct={department === 'IGT'} {...handlers} />
      </div>

      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        <LeadCardList leads={leads} isLoading={isLoading} showProduct={department === 'IGT'} {...handlers} />
      </div>

      <PaginationBar
        page={data?.page ?? 1}
        totalPages={Math.max(1, Math.ceil(total / pageSize))}
        total={total}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <AddLeadDialog open={adding} onClose={() => setAdding(false)} department={department} />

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
        key={closingLead?.id ?? 'none'}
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
    </div>
  );
}
