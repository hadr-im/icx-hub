// ApplicantsPage: incoming applications from EXPA (spec §11), read-only,
// until approval — approved EPs move to the Approved page. IGV sees GV, IGT sees GTa and GTe; the LCP and Admin see the
// department selected. Not for BD.

import { useCallback, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, Mail, Phone, Target, User } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { BandedTable, type BandGroup } from '@/components/ui/banded-table';
import { TruncatedText } from '@/components/crm/cells/TruncatedText';
import { DateCell } from '@/components/crm/cells/DateCell';
import { MobileCard, CardInfoRow, CardSection } from '@/components/crm/MobileCard';
import { ApplicationFilters } from '@/components/applications/ApplicationFilters';
import {
  APPLICANT_STATUSES,
  CvLink,
  ExpaLink,
  MemberCommittee,
  ProductBadge,
  StatusPill,
} from '@/components/applications/ApplicationBits';
import { useApplicants } from '@/hooks/useApplications';
import { useAuth } from '@/hooks/useAuth';
import { codeFromDepartmentId, DEPARTMENT_BRAND } from '@/lib/departmentBrand';
import type { Application, ApplicationFilters as Filters } from '@/types/application';

const col = createColumnHelper<Application>();

const GROUPS: BandGroup[] = [
  { label: 'Applicant', tone: 1, columnIds: ['personId', 'fullName', 'homeLc', 'homeMc'] },
  { label: 'Opportunity', tone: 2, columnIds: ['opportunityId', 'opportunity', 'product', 'organisation'] },
  { label: 'Contact', tone: 3, columnIds: ['email', 'phone', 'cv'] },
  { label: 'Backgrounds', tone: 4, columnIds: ['backgrounds'] },
  { label: 'Dates', tone: 5, columnIds: ['appliedAt', 'experienceEndDate', 'experienceStartDate'] },
  { label: 'Status', tone: 1, columnIds: ['status'] },
];

// The order the Google Sheet had, which people already know.
const COLUMNS = [
  col.accessor('personId', { header: 'ID', cell: (i) => <ExpaLink id={i.getValue()} kind="people" />, meta: { sticky: 'left', minWidth: 90 } }),
  col.accessor('fullName', { header: 'Full Name', cell: (i) => <TruncatedText value={i.getValue()} className="text-sm font-semibold truncate max-w-44 block" />, meta: { sticky: 'left', minWidth: 200 } }),
  col.accessor('homeLc', { header: 'Home LC', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-40 block" />, meta: { minWidth: 170 } }),
  col.display({ id: 'homeMc', header: 'Home MC', cell: ({ row }) => <MemberCommittee name={row.original.homeMc} country={row.original.homeMcCountry} />, meta: { minWidth: 160 } }),
  col.accessor('opportunityId', { header: 'Opp-id', cell: (i) => <ExpaLink id={i.getValue()} kind="opportunities" />, meta: { minWidth: 100 } }),
  col.accessor('opportunityTitle', { id: 'opportunity', header: 'Opportunity', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
  col.accessor('product', { header: 'Product', cell: (i) => <ProductBadge product={i.getValue()} />, meta: { minWidth: 90 } }),
  col.accessor('organisation', { header: 'Opportunity Provider', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
  col.accessor('email', { header: 'Email', cell: (i) => <TruncatedText value={i.getValue()} className="text-xs truncate max-w-44 block" />, meta: { minWidth: 190 } }),
  col.accessor('phone', { header: 'Phone', cell: (i) => <span className="text-xs whitespace-nowrap tabular-nums">{i.getValue() ?? '—'}</span>, meta: { minWidth: 140 } }),
  col.accessor('cvUrl', { id: 'cv', header: 'CV', cell: (i) => <CvLink url={i.getValue()} />, meta: { minWidth: 110 } }),
  col.accessor('backgrounds', { header: 'Backgrounds', cell: (i) => <TruncatedText value={i.getValue().join(', ') || null} className="text-xs truncate max-w-52 block" />, meta: { minWidth: 220 } }),
  col.accessor('appliedAt', { header: 'Applied At', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 120 } }),
  col.accessor('experienceEndDate', { header: 'Experience end date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 160 } }),
  col.accessor('experienceStartDate', { header: 'Experience start date', cell: (i) => <DateCell value={i.getValue()} />, meta: { minWidth: 170 } }),
  col.accessor('status', { header: 'Status', cell: (i) => <StatusPill status={i.getValue()} />, meta: { minWidth: 150 } }),
];

export default function ApplicantsPage() {
  const { user } = useAuth();
  const code = codeFromDepartmentId(user?.departmentId);
  if (code !== 'IGV' && code !== 'IGT') return <Navigate to="/" replace />;
  return <Applicants key={code} code={code} />;
}

function Applicants({ code }: { code: 'IGV' | 'IGT' }) {
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const changeFilters = useCallback((f: Filters) => {
    setFilters(f);
    setPage(1);
  }, []);
  const { data, isLoading } = useApplicants(code.toLowerCase(), filters, page);
  const rows = useMemo(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Applicants"
        subtitle={`${DEPARTMENT_BRAND[code].fullName} — incoming applications from EXPA until approval, refreshed every 30 minutes`}
      />

      <div className="shrink-0 px-4 md:px-6 py-3 bg-background border-b border-border/60">
        <ApplicationFilters code={code} page="applicants" statuses={APPLICANT_STATUSES} onFiltersChange={changeFilters} />
      </div>

      <div className="hidden md:flex flex-col flex-1 min-h-0 px-4 md:px-6 py-4">
        <BandedTable
          rows={rows}
          columns={COLUMNS}
          groups={GROUPS}
          isLoading={isLoading}
          getRowId={(a) => a.id}
          emptyMessage="No applicants match. Try adjusting your filters."
        />
      </div>

      <div className="md:hidden flex-1 overflow-auto px-4 py-4">
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">No applicants match.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((a) => (
              <MobileCard
                key={a.id}
                fullName={a.fullName}
                subline={<span className="inline-flex items-center gap-1.5"><ProductBadge product={a.product} /> · <DateCell value={a.appliedAt} /></span>}
                headerRight={<StatusPill status={a.status} />}
              >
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
        )}
      </div>

      <PaginationBar
        page={data?.page ?? 1}
        totalPages={Math.max(1, Math.ceil(total / (data?.pageSize ?? 50)))}
        total={total}
        pageSize={data?.pageSize ?? 50}
        onPageChange={setPage}
      />
    </div>
  );
}
