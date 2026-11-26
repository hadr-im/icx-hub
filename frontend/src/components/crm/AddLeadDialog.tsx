/*
  Adding a lead (spec §8).

  Required: customer name, field, at least one phone or email, and for IGT the
  product. Before saving, the lead is checked against every lead in the app
  (spec §7.5):
    - a phone or email another lead holds blocks the save, and says whose it is;
    - a same or similar name only warns, listing the matches, with
      "Continue anyway".
*/

import { useState } from 'react';
import { AlertTriangle, Loader2, Plus, X } from 'lucide-react';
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
import { useCreateLead, useDuplicateCheck } from '@/hooks/useLeads';
import { ADDRESSES, contactError, IGT_PRODUCTS, LEAD_FIELDS } from '@/lib/leadOptions';
import { DEPARTMENT_BRAND, type DepartmentCode } from '@/lib/departmentBrand';
import { ProductPill } from './cells/LeadCells';
import type { ContactConflict, LeadField, LeadProduct, SimilarLead } from '@/types/lead';
import { cn } from '@/lib/utils';

interface AddLeadDialogProps {
  open: boolean;
  onClose: () => void;
  department: DepartmentCode;
}

interface FormState {
  customerName: string;
  field: LeadField | '';
  product: LeadProduct | '';
  address: string;
  phones: string[];
  emails: string[];
}

const EMPTY: FormState = { customerName: '', field: '', product: '', address: '', phones: [''], emails: [''] };

function blockedMessage(c: ContactConflict) {
  return `This lead already exists in ${c.departmentCode}, owned by ${c.ownerName}.`;
}

export function AddLeadDialog({ open, onClose, department }: AddLeadDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [blocked, setBlocked] = useState<ContactConflict | null>(null);
  const [similar, setSimilar] = useState<SimilarLead[] | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const isIgt = department === 'IGT';
  const { mutateAsync: check, isPending: isChecking } = useDuplicateCheck();
  const { mutate: create, isPending: isSaving } = useCreateLead();

  function close() {
    setForm(EMPTY);
    setBlocked(null);
    setSimilar(null);
    setShowErrors(false);
    onClose();
  }

  // Any edit makes an earlier check stale.
  function patch(next: Partial<FormState>) {
    setForm((f) => ({ ...f, ...next }));
    setBlocked(null);
    setSimilar(null);
  }

  const phones = form.phones.map((p) => p.trim()).filter(Boolean);
  const emails = form.emails.map((e) => e.trim()).filter(Boolean);
  const errors = {
    customerName: form.customerName.trim().length < 2 ? 'Enter the customer name' : null,
    field: !form.field ? 'Choose a field' : null,
    product: isIgt && !form.product ? 'Choose GTa or GTe' : null,
    contacts: phones.length + emails.length === 0 ? 'Add at least one phone number or email' : null,
  };
  const phoneErrors = form.phones.map((p) => contactError('phone', p));
  const emailErrors = form.emails.map((e) => contactError('email', e));
  const valid =
    Object.values(errors).every((e) => !e) && phoneErrors.every((e) => !e) && emailErrors.every((e) => !e);

  function save() {
    create(
      {
        customerName: form.customerName.trim(),
        field: form.field as LeadField,
        ...(isIgt ? { product: form.product as LeadProduct } : {}),
        address: form.address.trim() || null,
        phones,
        emails,
      },
      {
        onSuccess: close,
        // Someone saved the same number a moment ago: show it as a block.
        onError: async (err) => {
          if ((err as { response?: { status?: number } }).response?.status !== 409) return;
          const result = await check({ phones, emails });
          setSimilar(null);
          if (result.blocked[0]) setBlocked(result.blocked[0]);
        },
      },
    );
  }

  async function submit() {
    setShowErrors(true);
    if (!valid) return;
    const result = await check({ customerName: form.customerName.trim(), phones, emails });
    if (result.blocked.length) {
      setBlocked(result.blocked[0]!);
      return;
    }
    if (result.similar.length) {
      setSimilar(result.similar);
      return;
    }
    save();
  }

  const busy = isChecking || isSaving;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a lead</DialogTitle>
          <DialogDescription>
            Added to your {DEPARTMENT_BRAND[department].label} CRM. Tracking unlocks once BD, your VP or the
            LCP validates it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <Field label="Customer name" required error={showErrors ? errors.customerName : null}>
            <Input
              id="customerName"
              value={form.customerName}
              placeholder="e.g. École Al Amal"
              onChange={(e) => patch({ customerName: e.target.value })}
            />
          </Field>

          <div className={cn('grid grid-cols-1 gap-3', isIgt && 'sm:grid-cols-2')}>
            <Field label="Field" required error={showErrors ? errors.field : null}>
              <Select value={form.field} onValueChange={(v) => patch({ field: (v ?? '') as LeadField })}>
                <SelectTrigger className="w-full" aria-label="Field">
                  <SelectValue placeholder="Choose a field">
                    {(v) => LEAD_FIELDS.find((f) => f.value === v)?.label ?? 'Choose a field'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {LEAD_FIELDS.map((f) => (
                    <SelectItem key={f.value} value={f.value} label={f.label}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {isIgt && (
              <Field label="Product" required error={showErrors ? errors.product : null}>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                  {IGT_PRODUCTS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => patch({ product: p.value })}
                      className={cn(
                        'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                        form.product === p.value ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {form.product === p.value ? <ProductPill product={p.value} label={p.label} /> : p.label}
                    </button>
                  ))}
                </div>
              </Field>
            )}
          </div>

          <Field label="Address">
            <Input
              id="address"
              list="lead-addresses"
              value={form.address}
              placeholder="Pick a place or type one"
              onChange={(e) => patch({ address: e.target.value })}
            />
            <datalist id="lead-addresses">
              {ADDRESSES.map((a) => <option key={a} value={a} />)}
            </datalist>
          </Field>

          <ContactList
            label="Phone number(s)"
            kind="phone"
            values={form.phones}
            errors={phoneErrors}
            onChange={(phones) => patch({ phones })}
          />
          <ContactList
            label="Email(s)"
            kind="email"
            values={form.emails}
            errors={emailErrors}
            onChange={(emails) => patch({ emails })}
          />
          {showErrors && errors.contacts && <p className="-mt-1 text-xs text-destructive">{errors.contacts}</p>}

          {blocked && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">{blockedMessage(blocked)}</p>
                <p className="mt-0.5 text-destructive/80">
                  {blocked.kind === 'PHONE' ? 'The phone number' : 'The email'} {blocked.value} belongs to “
                  {blocked.customerName}”. Talk to {blocked.ownerName} before reaching out.
                </p>
              </div>
            </div>
          )}

          {similar && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-amber-700">
                <AlertTriangle size={14} /> A lead with a similar name already exists
              </p>
              <ul className="mt-1.5 space-y-1">
                {similar.map((s) => (
                  <li key={s.leadId} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">{s.customerName}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {s.departmentCode} · {s.ownerName}
                      {s.identical && ' · same name'}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-muted-foreground">
                None of the phones or emails match, so this may be a different customer.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          {similar ? (
            <Button onClick={save} disabled={busy}>
              {isSaving && <Loader2 className="animate-spin" />}
              Continue anyway
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy || !!blocked}>
              {busy && <Loader2 className="animate-spin" />}
              Add lead
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function ContactList({
  label,
  kind,
  values,
  errors,
  onChange,
}: {
  label: string;
  kind: 'phone' | 'email';
  values: string[];
  errors: (string | null)[];
  onChange: (values: string[]) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {values.map((v, i) => (
        <div key={i} className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <Input
              value={v}
              inputMode={kind === 'phone' ? 'numeric' : 'email'}
              placeholder={kind === 'phone' ? '98 765 432' : 'name@company.tn'}
              onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {values.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(values.filter((_, j) => j !== i))}
                className="shrink-0 rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Remove"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {errors[i] && <p className="text-xs text-destructive">{errors[i]}</p>}
        </div>
      ))}
      {values.length < 10 && (
        <button
          type="button"
          onClick={() => onChange([...values, ''])}
          className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <Plus size={13} /> Add another
        </button>
      )}
    </div>
  );
}
