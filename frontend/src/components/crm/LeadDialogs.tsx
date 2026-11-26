// Two small questions the CRM has to ask mid-edit.

import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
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
import type { SimilarLead } from '@/types/lead';

/*
  Renaming a lead to a name another lead already has, or one close to it
  (spec §7.5). A warning, never a block: the user may go ahead.
*/
export function SimilarNameDialog({
  name,
  matches,
  onContinue,
  onCancel,
}: {
  name: string | null;
  matches: SimilarLead[];
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={!!name} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600" /> Similar name found
          </DialogTitle>
          <DialogDescription>
            “{name}” is the same as, or close to, a lead that already exists. None of the phones or
            emails match, so it may be a different customer.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-1 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
          {matches.map((s) => (
            <li key={s.leadId} className="flex items-center justify-between gap-2 py-0.5">
              <span className="truncate font-medium">{s.customerName}</span>
              <span className="shrink-0 text-muted-foreground">
                {s.departmentCode} · {s.ownerName}
              </span>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button onClick={onContinue}>Continue anyway</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/*
  Closed won has to say how many openings it brought (spec §7.2), so the
  status and the number are saved together.
*/
export function ClosedWonDialog({
  customerName,
  isPending,
  onConfirm,
  onCancel,
}: {
  customerName: string | null;
  isPending: boolean;
  onConfirm: (openings: number) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState('');

  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1;

  return (
    <Dialog open={!!customerName} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Closed won 🎉</DialogTitle>
          <DialogDescription>How many openings did {customerName} commit to?</DialogDescription>
        </DialogHeader>
        <Input
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          autoFocus
          value={value}
          placeholder="Number of openings"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && valid) onConfirm(n); }}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel} disabled={isPending}>Cancel</Button>
          <Button onClick={() => onConfirm(n)} disabled={!valid || isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
