// Small pieces the Applicants and Approved pages share.

import { FileText } from 'lucide-react';
import { SoftBadge, type SoftBadgeTone } from '@/components/ui/soft-badge';
import { ProductPill } from '@/components/crm/cells/LeadCells';
import type { LeadProduct } from '@/types/lead';

/*
  EXPA's statuses as pills, toned like the CRM's: grey while open, blue when
  matched, amber when approved, teal once the exchange starts, green when it
  is done, rose for every way an application ends without one.
*/
const STATUS: Record<string, { label: string; tone: SoftBadgeTone }> = {
  // A manual applicant: in the offline process, not on EXPA yet.
  offline: { label: 'Offline', tone: 'bd' },
  open: { label: 'Open', tone: 'neutral' },
  applied: { label: 'Applied', tone: 'neutral' },
  accepted: { label: 'Accepted', tone: 'blue' },
  matched: { label: 'Matched', tone: 'blue' },
  approved: { label: 'Approved', tone: 'amber' },
  realized: { label: 'Realised', tone: 'blue' },
  finished: { label: 'Finished', tone: 'green' },
  completed: { label: 'Completed', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  withdrawn: { label: 'Withdrawn', tone: 'red' },
  approval_broken: { label: 'Approval broken', tone: 'red' },
  realization_broken: { label: 'Realisation broken', tone: 'red' },
};

export const statusLabel = (s: string) =>
  STATUS[s]?.label ?? s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function StatusPill({ status }: { status: string }) {
  return <SoftBadge tone={STATUS[status]?.tone ?? 'neutral'}>{statusLabel(status)}</SoftBadge>;
}

// Applicants stop at approval: from there they are on the Approved page.
const APPROVED_OR_BEYOND = ['approved', 'realized', 'finished', 'completed'];
export const APPLICANT_STATUSES = Object.keys(STATUS)
  .filter((s) => !APPROVED_OR_BEYOND.includes(s) && s !== 'offline')
  .map((value) => ({ value, label: statusLabel(value) }));
// My Applicants also holds manual applicants, still in the offline process.
export const MY_APPLICANT_STATUSES = [...APPLICANT_STATUSES, { value: 'offline', label: statusLabel('offline') }];
export const APPROVED_STATUSES = APPROVED_OR_BEYOND.map((value) => ({
  value,
  label: statusLabel(value),
}));

const PRODUCT_SHORT: Record<LeadProduct, string> = { GV: 'GV', GTA: 'GTa', GTE: 'GTe' };
export function ProductBadge({ product }: { product: LeadProduct }) {
  return <ProductPill product={product} label={PRODUCT_SHORT[product]} />;
}

/*
  The home MC with its country's flag. Flags come as images: Windows does
  not draw flag emoji, it prints the two letters instead.
*/
export function MemberCommittee({ name, country }: { name: string | null; country: string | null }) {
  if (!name) return <span className="text-muted-foreground text-xs">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap" title={name}>
      {country && /^[A-Z]{2}$/.test(country) && (
        <img
          src={`https://flagcdn.com/w20/${country.toLowerCase()}.png`}
          srcSet={`https://flagcdn.com/w40/${country.toLowerCase()}.png 2x`}
          width={18}
          height={12}
          alt=""
          loading="lazy"
          className="shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
        />
      )}
      <span className="truncate max-w-32">{name}</span>
    </span>
  );
}

// The applicant's CV on EXPA, in a new tab.
export function CvLink({ url }: { url: string | null }) {
  if (!url) return <span className="text-muted-foreground text-xs">—</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-medium text-aiesec-blue hover:underline"
    >
      <FileText size={13} /> Open CV
    </a>
  );
}

export function ExpaLink({ id, kind }: { id: string | null; kind: 'people' | 'opportunities' }) {
  if (!id) return <span className="text-muted-foreground text-xs">—</span>;
  return (
    <a
      href={`https://expa.aiesec.org/${kind}/${id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-xs text-muted-foreground hover:text-aiesec-blue hover:underline"
    >
      {id}
    </a>
  );
}
