/*
  Linking a manual applicant (offline process) to the EXPA applicant they
  became (spec §11). One dialog, two steps, names only:

    1. pick the EP from the EXPA applicants nobody is linked to yet
    2. pick the manual applicant they were, and Link

  The manual applicant's member and tracking then replace the EXPA one's;
  Unlink (on the Manual Applicants page, "Linked" tab) puts both back.
*/

import { useEffect, useState } from 'react';
import { ArrowLeft, Link2, Loader2, Search } from 'lucide-react';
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

function NameList({
  items,
  isLoading,
  selectedId,
  onSelect,
  empty,
}: {
  items: Application[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (a: Application) => void;
  empty: string;
}) {
  return (
    <div className="max-h-80 space-y-1 overflow-y-auto">
      {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
      {!isLoading && items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>}
      {!isLoading &&
        items.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onSelect(a)}
            className={cn(
              'w-full rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-muted/60',
              selectedId === a.id && 'border-aiesec-blue bg-aiesec-blue/5 text-aiesec-blue',
            )}
          >
            {a.fullName}
          </button>
        ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input autoFocus value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 rounded-lg border-0 bg-muted pl-8 text-sm" />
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
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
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
            />
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Link {ep.fullName}</DialogTitle>
              <DialogDescription>Choose the manual applicant they were.</DialogDescription>
            </DialogHeader>
            <SearchBox value={manualQuery} onChange={setManualQuery} placeholder="Search manual applicants…" />
            <NameList
              items={manuals}
              isLoading={loadingManual}
              selectedId={manual?.id ?? null}
              onSelect={setManual}
              empty={candidates.length ? 'Nobody by that name.' : 'No manual applicants waiting to be linked.'}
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
