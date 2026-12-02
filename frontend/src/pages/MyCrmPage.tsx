// MyCrmPage: the daily screen for members, team leaders and VPs of IGV and
// IGT — their own leads (spec §7, §9).

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { LeadFilters } from '@/components/crm/LeadFilters';
import { LeadWorkspace } from '@/components/crm/LeadWorkspace';
import { ContactedBadge } from '@/components/crm/ContactedBadge';
import { AddLeadDialog } from '@/components/crm/AddLeadDialog';
import { useMyLeads } from '@/hooks/useLeads';
import { useAuth } from '@/hooks/useAuth';
import { codeFromDepartmentId } from '@/lib/departmentBrand';
import type { LeadFilters as Filters } from '@/types/lead';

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
  // A VP's leads, and BD's, skip validation: no column, no filter.
  const isVp = user?.role === 'VP' || department === 'BD';
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="My CRM"
        subtitle="Your sales leads, from first call to closing"
        actions={data ? <ContactedBadge contacted={data.contacted} total={data.total} /> : null}
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <LeadFilters
          onFiltersChange={changeFilters}
          showValidation={!isVp}
          actions={
            <Button onClick={() => setAdding(true)} className="h-8 gap-1.5 text-xs">
              <Plus size={14} /> Add lead
            </Button>
          }
        />
      </div>

      <LeadWorkspace
        showValidation={!isVp}
        data={data}
        isLoading={isLoading}
        showProduct={department === 'IGT'}
        emptyMessage="No leads yet. Add your first one."
        onPageChange={setPage}
      />

      <AddLeadDialog open={adding} onClose={() => setAdding(false)} department={department} />
    </div>
  );
}
