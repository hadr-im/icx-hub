/*
  Adding a lead (spec §8).

  Required: customer name, field, at least one phone or email, and for IGT the
  product. Before saving, the lead is checked against every lead in the app
  (spec §7.5):
    - a phone or email another lead holds, or a same or similar name, shows
      one plain line per lead saying whose it is, then "Add anyway" (one
      person can own two businesses with the same contacts).
*/

import { useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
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
import { SuggestInput } from '@/components/ui/suggest-input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateLead, useDuplicateCheck } from '@/hooks/useLeads';
import { useAuth } from '@/hooks/useAuth';
import { duplicateFindings } from '@/lib/duplicateWarnings';
import { ADDRESSES, contactErrors, IGT_PRODUCTS, LEAD_FIELDS } from '@/lib/leadOptions';
import { DEPARTMENT_BRAND, type DepartmentCode } from '@/lib/departmentBrand';
import { ProductPill } from './cells/LeadCells';
import type { LeadField, LeadProduct } from '@/types/lead';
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

export function AddLeadDialog({ open, onClose, department }: AddLeadDialogProps) {
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY);
  // What the duplicate check found. Errors block; warnings make the
  // button "Add anyway".
  const [blocked, setBlocked] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[] | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const isIgt = department === 'IGT';
  const { mutateAsync: check, isPending: isChecking } = useDuplicateCheck();
  const { mutate: create, isPending: isSaving } = useCreateLead();

  function close() {
    setForm(EMPTY);
    setBlocked([]);
    setWarnings(null);
    setShowErrors(false);
    onClose();
  }

  // Any edit makes an earlier check stale.
  function patch(next: Partial<FormState>) {
    setForm((f) => ({ ...f, ...next }));
    setBlocked([]);
    setWarnings(null);
  }

  const phones = form.phones.map((p) => p.trim()).filter(Boolean);
  const emails = form.emails.map((e) => e.trim()).filter(Boolean);
  const errors = {
    customerName: form.customerName.trim().length < 2 ? 'Enter the customer name' : null,
    field: !form.field ? 'Choose a field' : null,
    product: isIgt && !form.product ? 'Choose GTa or GTe' : null,
    contacts: phones.length + emails.length === 0 ? 'Add at least one phone number or email' : null,
  };
  const phoneErrors = contactErrors('phone', form.phones);
  const emailErrors = contactErrors('email', form.emails);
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
      { onSuccess: close },
    );
  }

  async function submit() {
    setShowErrors(true);
    if (!valid) return;
    const result = await check({ customerName: form.customerName.trim(), phones, emails });
    const { errors: same, warnings: found } = duplicateFindings(result, user?.id);
    if (same.length) {
      setBlocked(same);
      setWarnings(null);
      return;
    }
    if (found.length) {
      setWarnings(found);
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
            Added to your {DEPARTMENT_BRAND[department].label} CRM.
            {user?.role === 'VP' || department === 'BD'
              ? ' You can track it straight away.'
              : ' Tracking unlocks once BD, your VP or the LCP validates it.'}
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
            <SuggestInput
              id="address"
              value={form.address}
              placeholder="Pick a place or type one"
              onChange={(address) => patch({ address })}
              suggestions={ADDRESSES}
            />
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
          {showErrors && errors.contacts && <p className="-mt-1 text-[13px] text-destructive">{errors.contacts}</p>}

          {/* The same lead: can't be added. */}
          {blocked.map((b) => (
            <p key={b} className="-mt-1 text-[13px] font-medium text-destructive">{b}</p>
          ))}
          {/* Plain lines; "Add anyway" below goes ahead. */}
          {warnings?.map((w) => (
            <p key={w} className="-mt-1 text-[13px] text-destructive">{w}</p>
          ))}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          {warnings ? (
            <Button onClick={save} disabled={busy}>
              {isSaving && <Loader2 className="animate-spin" />}
              Add anyway
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy || blocked.length > 0}>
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
      {error && <p className="text-[13px] text-destructive">{error}</p>}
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
          {errors[i] && <p className="text-[13px] text-destructive">{errors[i]}</p>}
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
