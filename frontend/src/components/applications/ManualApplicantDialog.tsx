/*
  Adding or editing a manual applicant (offline process, spec §11): who they
  are, where they come from, what they are going for, and who follows them.
  IGT also chooses GTa or GTe, which decides the tracking columns.
*/

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApplicationFilterOptions, useSaveManual } from '@/hooks/useApplications';
import type { Application, ManualApplicantPayload } from '@/types/application';
import type { Member } from './MemberCell';
import { cn } from '@/lib/utils';

interface Props {
  code: 'IGV' | 'IGT';
  open: boolean;
  // Editing this one; absent when adding.
  editing: Application | null;
  members: Member[];
  onClose: () => void;
}

const NONE = '__none__';

export function ManualApplicantDialog({ code, open, editing, members, onClose }: Props) {
  const [form, setForm] = useState(() => ({
    fullName: editing?.fullName ?? '',
    phone: editing?.phone ?? '',
    email: editing?.email ?? '',
    cvUrl: editing?.cvUrl ?? '',
    homeLc: editing?.homeLc ?? '',
    opportunityTitle: editing?.opportunityTitle ?? '',
    product: (editing?.product === 'GTA' || editing?.product === 'GTE' ? editing.product : '') as '' | 'GTA' | 'GTE',
    memberId: editing?.assignedMember?.id ?? '',
  }));
  const [showErrors, setShowErrors] = useState(false);
  const { data: options } = useApplicationFilterOptions(code.toLowerCase(), 'applicants');
  const { mutate: save, isPending } = useSaveManual(code.toLowerCase());
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const errors = {
    fullName: form.fullName.trim().length < 2 ? 'Enter the full name' : null,
    product: code === 'IGT' && !form.product ? 'Choose GTa or GTe' : null,
    cvUrl: form.cvUrl.trim() && !/^https?:\/\//i.test(form.cvUrl.trim()) ? 'Paste the full link (https://…)' : null,
    email: form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? 'Not a valid email' : null,
  };
  const valid = Object.values(errors).every((e) => !e);

  function submit() {
    setShowErrors(true);
    if (!valid) return;
    const payload: ManualApplicantPayload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      cvUrl: form.cvUrl.trim() || null,
      homeLc: form.homeLc.trim() || null,
      opportunityTitle: form.opportunityTitle.trim() || null,
      ...(code === 'IGT' && form.product ? { product: form.product } : {}),
      memberId: form.memberId || null,
    };
    save({ id: editing?.id, payload }, { onSuccess: onClose });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto gap-5">
        <DialogHeader className="pb-1">
          <DialogTitle>{editing ? 'Edit manual applicant' : 'Add a manual applicant'}</DialogTitle>
          <DialogDescription>
            Someone in the offline process, not on EXPA yet. When they apply, link them from Applicants and their
            tracking moves over.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-2">
          <Field label="Full name" required error={showErrors ? errors.fullName : null}>
            <Input value={form.fullName} onChange={(e) => set('fullName')(e.target.value)} placeholder="As on their CV" />
          </Field>

          {code === 'IGT' && (
            <Field label="Product" required error={showErrors ? errors.product : null}>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                {(['GTA', 'GTE'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set('product')(p)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      form.product === p ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {p === 'GTA' ? 'GTa' : 'GTe'}
                  </button>
                ))}
              </div>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
            <Field label="Phone number">
              <Input
                value={form.phone}
                onChange={(e) => set('phone')(e.target.value.replace(/\D/g, '').slice(0, 15))}
                inputMode="numeric"
                placeholder="201001234567"
              />
            </Field>
            <Field label="Email" error={showErrors ? errors.email : null}>
              <Input value={form.email} onChange={(e) => set('email')(e.target.value)} inputMode="email" />
            </Field>
          </div>

          <Field label="CV link" error={showErrors ? errors.cvUrl : null}>
            <Input value={form.cvUrl} onChange={(e) => set('cvUrl')(e.target.value)} placeholder="https://drive.google.com/…" />
          </Field>

          <Field label="IR group (LC)">
            <SuggestInput
              value={form.homeLc}
              onChange={set('homeLc')}
              suggestions={(options?.lcs ?? []).map((l) => l.name)}
              placeholder="e.g. AIESEC in Alexandria"
            />
          </Field>

          <Field label="Opportunity">
            <Input value={form.opportunityTitle} onChange={(e) => set('opportunityTitle')(e.target.value)} placeholder="The opportunity they are going for" />
          </Field>

          {members.length > 0 && (
            <Field label="Member following them">
              <Select value={form.memberId || NONE} onValueChange={(v) => set('memberId')(!v || v === NONE ? '' : String(v))}>
                <SelectTrigger className="w-full" aria-label="Member">
                  <SelectValue>{(v) => (v && v !== NONE ? members.find((m) => m.id === v)?.fullName ?? 'Not assigned' : 'Not assigned')}</SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={NONE} label="Not assigned"><span className="text-muted-foreground">Not assigned</span></SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id} label={m.fullName}>{m.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            {editing ? 'Save' : 'Add applicant'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string | null; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/*
  A text field that suggests known values as you type — the LCs applicants
  have come from — while still taking anything typed. Drawn by the app, not
  the browser's datalist, whose popup cannot be styled. The list opens in
  the flow under the field, so the dialog's scrolling never clips it.
*/
function SuggestInput({
  value,
  onChange,
  suggestions,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const q = value.trim().toLowerCase();
  const matches = suggestions.filter((sug) => sug.toLowerCase().includes(q) && sug.toLowerCase() !== q).slice(0, 8);

  return (
    <div>
      <Input
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
        autoComplete="off"
      />
      {open && matches.length > 0 && (
        <div className="mt-1.5 max-h-48 overflow-y-auto rounded-lg border bg-popover py-1 shadow-sm">
          {matches.map((m) => (
            <button
              key={m}
              type="button"
              // Before the input's blur closes the list.
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(m);
                setOpen(false);
              }}
              className="block w-full truncate px-3 py-2 text-left text-sm hover:bg-muted"
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
