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
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDepartmentMembers } from '@/hooks/useDepartmentMembers';
import type { Lead, SimilarLead } from '@/types/lead';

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
  Deleting is for a lead added in the wrong department (spec §7.6); its
  comments go with it.
*/
export function DeleteLeadDialog({
  lead,
  isPending,
  onConfirm,
  onCancel,
}: {
  lead: Lead | null;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={!!lead} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete “{lead?.customerName}”?</DialogTitle>
          <DialogDescription>This can’t be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel} disabled={isPending}>Cancel</Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Delete lead
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/*
  Handing a leaver's lead to someone still in the department (spec §7.6).
  Offers to move all of the leaver's leads at once, since someone leaving
  rarely leaves just one behind.
*/
export function ReassignDialog({
  lead,
  otherLeadCount,
  isPending,
  onConfirm,
  onCancel,
}: {
  lead: Lead | null;
  // How many leads the leaver has in this department, this one included.
  otherLeadCount: number;
  isPending: boolean;
  onConfirm: (toOwnerId: string, allOfOwner: boolean) => void;
  onCancel: () => void;
}) {
  const [to, setTo] = useState('');
  const [all, setAll] = useState(true);
  const { data: members = [], isLoading } = useDepartmentMembers(
    lead ? `dpt-${lead.departmentCode.toLowerCase()}` : null,
  );
  const candidates = members.filter(
    (m) => m.id !== lead?.owner.id && ['MEMBER', 'TEAM_LEADER', 'VP'].includes(m.role),
  );

  return (
    <Dialog open={!!lead} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reassign “{lead?.customerName}”</DialogTitle>
          <DialogDescription>
            {lead?.owner.fullName} has left. The lead moves with its validation, tracking and
            comments.
          </DialogDescription>
        </DialogHeader>

        <Select value={to} onValueChange={(v) => setTo(String(v ?? ''))}>
          <SelectTrigger className="w-full" aria-label="New owner">
            <SelectValue placeholder={isLoading ? 'Loading…' : 'Choose who takes it over'}>
              {(v) => candidates.find((m) => m.id === v)?.fullName ?? 'Choose who takes it over'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {candidates.map((m) => (
              <SelectItem key={m.id} value={m.id} label={m.fullName}>
                {m.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {otherLeadCount > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={all} onCheckedChange={(c) => setAll(Boolean(c))} />
            Move all {otherLeadCount} of {lead?.owner.fullName}’s leads
          </label>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onCancel} disabled={isPending}>Cancel</Button>
          <Button onClick={() => onConfirm(to, all && otherLeadCount > 1)} disabled={!to || isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Reassign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/*
  The ticked leads of someone who has left, to one person of the department.
  They leave the leaver's CRM and land in the new owner's, with their
  validation, tracking and comments.
*/
export function BulkReassignDialog({
  open,
  count,
  leaverId,
  leaverName,
  departmentCode,
  isPending,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  count: number;
  leaverId: string;
  leaverName: string;
  departmentCode: string;
  isPending: boolean;
  onConfirm: (toOwnerId: string) => void;
  onCancel: () => void;
}) {
  const [to, setTo] = useState('');
  const { data: members = [], isLoading } = useDepartmentMembers(open ? `dpt-${departmentCode.toLowerCase()}` : null);
  const candidates = members.filter((m) => m.id !== leaverId && ['MEMBER', 'TEAM_LEADER', 'VP'].includes(m.role));

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reassign {count} lead{count === 1 ? '' : 's'}</DialogTitle>
          <DialogDescription>From {leaverName} to someone in {departmentCode.toUpperCase()}.</DialogDescription>
        </DialogHeader>

        <Select value={to} onValueChange={(v) => setTo(String(v ?? ''))}>
          <SelectTrigger className="w-full" aria-label="New owner">
            <SelectValue placeholder={isLoading ? 'Loading…' : 'Choose who takes them over'}>
              {(v) => candidates.find((m) => m.id === v)?.fullName ?? 'Choose who takes them over'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {candidates.map((m) => (
              <SelectItem key={m.id} value={m.id} label={m.fullName}>
                {m.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DialogFooter>
          <Button variant="ghost" onClick={onCancel} disabled={isPending}>Cancel</Button>
          <Button onClick={() => onConfirm(to)} disabled={!to || isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Reassign
          </Button>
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
