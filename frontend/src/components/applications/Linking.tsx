/*
  Linking a manual applicant (offline process) to the EXPA applicant they
  became (spec §11). One dialog, two steps, names only:

    1. pick the EP from the EXPA applicants nobody is linked to yet
    2. pick the manual applicant they were, and Link

  The manual applicant's member and tracking then replace the EXPA one's;
  Unlink (on the Manual Applicants page, "Linked" tab) puts both back.
*/

import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Link2, Loader2, Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useLinkCandidates, useLinkManual, useLinkable } from '@/hooks/useApplications';
import type { Application } from '@/types/application';
import { cn } from '@/lib/utils';

/*
  One bordered list with dividers rather than a stack of boxes: lighter to
  scan. It scrolls in a wrapper, so the scrollbar sits outside the frame.
*/
function NameList({
  items,
  isLoading,
  selectedId,
  onSelect,
  empty,
  detail,
  aside,
}: {
  items: Application[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (a: Application) => void;
  empty: string;
  // One short grey line under the name.
  detail?: (a: Application) => string;
  // Or a grey note right beside the name, on the same line.
  aside?: (a: Application) => string | null;
}) {
  return (
    // The wrapper scrolls and the frame sits inside it, so the scrollbar
    // runs beside the list rather than inside its border.
    <div className="mt-1.5 max-h-72 overflow-y-auto pr-2 -mr-2">
      <div className="rounded-lg border divide-y">
      {isLoading &&
        ['w-40', 'w-28', 'w-48', 'w-32', 'w-36'].map((w, i) => (
          <div key={i} className="flex h-14 flex-col justify-center gap-1.5 px-3">
            <Skeleton className={cn('h-3.5 rounded', w)} />
            <Skeleton className="h-2.5 w-52 rounded" />
          </div>
        ))}
      {!isLoading && items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">{empty}</p>}
      {!isLoading &&
        items.map((a) => {
          const selected = selectedId === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelect(a)}
              className={cn(
                'flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/60',
                selected && 'bg-bd/5 hover:bg-bd/10',
              )}
            >
              <span className="min-w-0">
                <span className={cn('block truncate font-medium', selected && 'font-semibold text-bd')}>
                  {a.fullName}
                  {aside && aside(a) && <span className="ml-2 font-normal text-muted-foreground">· {aside(a)}</span>}
                </span>
                {detail && detail(a) && <span className="block truncate text-xs text-muted-foreground">{detail(a)}</span>}
              </span>
              {selected ? <Check size={15} className="shrink-0 text-bd" /> : <ChevronRight size={15} className="shrink-0 text-muted-foreground/50" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 rounded-lg border-0 bg-muted pl-9 text-sm focus-visible:border-transparent focus-visible:ring-1 focus-visible:ring-ring/40"
      />
    </div>
  );
}

// "Scale Up! [4 weeks]" → "Scale Up!"
const shortOpportunity = (t: string | null) => t?.replace(/\s*\[[^\]]*\]\s*$/, '') ?? null;

// Step one: the name, and beside it the opportunity they applied to.
const epAside = (a: Application) => shortOpportunity(a.opportunityTitle);
const manualDetail = (a: Application) =>
  [a.homeLc, a.phone, a.assignedMember && `followed by ${a.assignedMember.fullName}`].filter(Boolean).join(' · ');

/*
  Who is being linked to whom: the EP in blue, the manual applicant in the
  BD purple once chosen, a dashed placeholder until then.
*/
function PairBadges({ ep, manual }: { ep: Application; manual: Application | null }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-aiesec-blue/10 px-2.5 py-1 text-xs font-semibold text-aiesec-blue">
        <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide opacity-70">EP</span>
        <span className="truncate">{ep.fullName}</span>
      </span>
      <Link2 size={14} className="shrink-0 text-muted-foreground" />
      {manual ? (
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-bd/10 px-2.5 py-1 text-xs font-semibold text-bd">
          <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide opacity-70">Manual</span>
          <span className="truncate">{manual.fullName}</span>
        </span>
      ) : (
        <span className="shrink-0 rounded-md border border-dashed px-2.5 py-1 text-xs text-muted-foreground">choose below</span>
      )}
    </div>
  );
}

export function LinkDialog({ code, open, onClose }: { code: 'IGV' | 'IGT'; open: boolean; onClose: () => void }) {
  const [ep, setEp] = useState<Application | null>(null);
  const [manual, setManual] = useState<Application | null>(null);

  // Step 1: EXPA applicants, searched on the server.
  const [epInput, setEpInput] = useState('');
  const [epSearch, setEpSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setEpSearch(epInput.trim()), 300);
    return () => clearTimeout(t);
  }, [epInput]);
  const { data: linkable, isLoading: loadingEps } = useLinkable(open && !ep ? code.toLowerCase() : null, epSearch);

  // Step 2: manual applicants, filtered here.
  const [manualQuery, setManualQuery] = useState('');
  const { data: candidates = [], isLoading: loadingManual } = useLinkCandidates(ep?.id ?? null);
  const manuals = candidates.filter((c) => c.fullName.toLowerCase().includes(manualQuery.trim().toLowerCase()));

  const { mutate: link, isPending } = useLinkManual();

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        {!ep ? (
          <>
            <DialogHeader>
              <DialogTitle>Link applicant</DialogTitle>
              <DialogDescription>Choose the EP who applied on EXPA.</DialogDescription>
            </DialogHeader>
            <SearchBox value={epInput} onChange={setEpInput} placeholder="Search applicants…" />
            <NameList
              items={linkable?.data ?? []}
              isLoading={loadingEps}
              selectedId={null}
              onSelect={(a) => {
                setEp(a);
                setManual(null);
              }}
              empty={epSearch ? 'Nobody by that name.' : 'No applicants left to link.'}
              aside={epAside}
            />
          </>
        ) : (
          <>
            <DialogHeader>
              {/* The pair sits on the title line; pr-8 keeps it clear of the close button. */}
              <div className="flex min-w-0 items-center gap-3 pr-8">
                <DialogTitle className="shrink-0">Link applicant</DialogTitle>
                <PairBadges ep={ep} manual={manual} />
              </div>
              <DialogDescription>Choose the manual applicant they were.</DialogDescription>
            </DialogHeader>
            <SearchBox value={manualQuery} onChange={setManualQuery} placeholder="Search manual applicants…" />
            <NameList
              items={manuals}
              isLoading={loadingManual}
              selectedId={manual?.id ?? null}
              onSelect={setManual}
              empty={candidates.length ? 'Nobody by that name.' : 'No manual applicants waiting to be linked.'}
              detail={manualDetail}
            />
            <DialogFooter className="sm:justify-between">
              <Button
                variant="ghost"
                className="gap-1"
                disabled={isPending}
                onClick={() => {
                  setEp(null);
                  setManual(null);
                  setManualQuery('');
                }}
              >
                <ArrowLeft size={14} /> Back
              </Button>
              <Button
                className="gap-1.5"
                disabled={!manual || isPending}
                onClick={() => manual && link({ id: ep.id, manualId: manual.id }, { onSuccess: onClose })}
              >
                {isPending ? <Loader2 className="animate-spin" /> : <Link2 size={14} />}
                Link
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
