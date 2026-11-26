/*
  The CRM's editable cells. Each takes a value, whether it may be changed,
  and a callback with the new value; none of them knows about the API. The
  table and the mobile cards render the same cells, so a rule shown in one
  (a cold call that can't be unticked, a closed-won lead asking for its
  openings) is shown in the other.
*/

import { useState, type ReactNode } from 'react';
import { CalendarPlus, Check, Lock, Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SoftBadge, type SoftBadgeTone } from '@/components/ui/soft-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TruncatedText } from './TruncatedText';
import { DateCell } from './DateCell';
import { ADDRESSES, contactErrors } from '@/lib/leadOptions';
import { cn } from '@/lib/utils';

const CLEAR = '__clear__';
const EMPTY = <span className="text-muted-foreground text-xs">—</span>;

// ─── Locked ────────────────────────────────────────────────────────────────

/*
  A tracking cell on a lead nobody has validated yet (spec §7.4). The value
  is still shown — un-validating keeps the data — but dimmed, and the lock
  says why it can't be touched.
*/
export function Locked({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex items-center justify-center gap-1 opacity-45 cursor-not-allowed select-none"
      title="Locked until BD, your VP or the LCP validates this lead"
    >
      <div className="pointer-events-none">{children}</div>
    </div>
  );
}

export function LockHint() {
  return <Lock size={11} className="text-muted-foreground/60" aria-hidden />;
}

// ─── Pill select ───────────────────────────────────────────────────────────

interface PillOption {
  value: string;
  label: string;
  tone?: SoftBadgeTone;
}

interface PillSelectCellProps {
  value: string | null;
  options: PillOption[];
  placeholder: string;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  // Status always has a value; the others can be cleared.
  clearable?: boolean;
  /** Plain text instead of a pill, for lists with no tones (Field). */
  plain?: boolean;
  /** Draws an option its own way (the product chips, in product colours). */
  renderOption?: (option: PillOption) => ReactNode;
}

/** GTa / GTe in their own colours, in the pastel badge shape (spec §3, §12). */
export function ProductPill({ product, label }: { product: 'GV' | 'GTA' | 'GTE'; label: string }) {
  const color = `var(--${product.toLowerCase()})`;
  return (
    <span
      className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-sm px-2 py-0.5 text-[11px] font-semibold"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      {label}
    </span>
  );
}

export function PillSelectCell({
  value,
  options,
  placeholder,
  onChange,
  disabled,
  clearable = true,
  plain = false,
  renderOption,
}: PillSelectCellProps) {
  const current = options.find((o) => o.value === value);
  const draw = (o: PillOption) =>
    renderOption ? renderOption(o) : plain ? o.label : <SoftBadge tone={o.tone ?? 'neutral'}>{o.label}</SoftBadge>;
  const shown = current ? (
    renderOption ? (
      draw(current)
    ) : plain ? (
      <span className="text-xs">{current.label}</span>
    ) : (
      <SoftBadge tone={current.tone ?? 'neutral'}>{current.label}</SoftBadge>
    )
  ) : (
    <span className="text-xs text-muted-foreground">{placeholder}</span>
  );

  if (disabled) return <div className="flex justify-center">{current ? shown : EMPTY}</div>;

  return (
    <Select value={value ?? ''} onValueChange={(v) => onChange(!v || v === CLEAR ? null : String(v))}>
      <SelectTrigger
        className="h-8 w-full min-w-fit justify-center gap-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs hover:border-border"
        aria-label={placeholder}
      >
        <SelectValue placeholder={placeholder}>{() => shown}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-72 w-auto! min-w-(--anchor-width) max-w-[min(90vw,22rem)] text-xs">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} label={o.label}>
            {draw(o)}
          </SelectItem>
        ))}
        {clearable && value && (
          <SelectItem value={CLEAR} label="Clear">
            <span className="text-muted-foreground">Clear</span>
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}

// ─── Toggle ────────────────────────────────────────────────────────────────

interface ToggleCellProps {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  /** One-way: once ticked, it stays ticked (the cold call). */
  oneWay?: boolean;
  label: string;
}

export function ToggleCell({ value, onChange, disabled, oneWay, label }: ToggleCellProps) {
  const locked = oneWay && value;
  return (
    <Checkbox
      checked={value}
      disabled={disabled || locked}
      onCheckedChange={(checked) => onChange(Boolean(checked))}
      aria-label={label}
      title={locked ? "A cold call can't be undone" : undefined}
      className={cn(
        // The primitive marks itself data-disabled (not :disabled), so the
        // not-allowed cursor has to be asked for on that attribute.
        'border-2 border-foreground/40 data-disabled:cursor-not-allowed',
        // A recorded fact, not an unavailable control: full contrast, no pointer.
        locked && 'data-disabled:cursor-default opacity-100 data-disabled:opacity-100',
      )}
    />
  );
}

// ─── Validation ────────────────────────────────────────────────────────────

interface ValidationCellProps {
  validated: boolean;
  validatedBy: { fullName: string } | null;
  validatedAt: string | null;
  canValidate: boolean;
  onChange: (validated: boolean) => void;
}

export function ValidationCell({ validated, validatedBy, validatedAt, canValidate, onChange }: ValidationCellProps) {
  const who = validatedBy
    ? `Validated by ${validatedBy.fullName}${validatedAt ? ` on ${new Date(validatedAt).toLocaleDateString()}` : ''}`
    : undefined;

  if (canValidate) {
    return (
      <Checkbox
        checked={validated}
        onCheckedChange={(checked) => onChange(Boolean(checked))}
        aria-label="Suspect validation"
        title={who ?? 'Validate this lead'}
        className="border-2 border-foreground/40"
      />
    );
  }
  return validated ? (
    <span title={who}>
      <SoftBadge tone="green">
        <Check size={11} strokeWidth={3} /> Validated
      </SoftBadge>
    </span>
  ) : (
    <SoftBadge tone="amber">Waiting</SoftBadge>
  );
}

// ─── Several values (phones, emails) ───────────────────────────────────────

interface MultiValueCellProps {
  values: string[];
  kind: 'phone' | 'email';
  onChange: (values: string[]) => void;
  disabled?: boolean;
  // Show just this one value (phone cards list each on its own row); the
  // editor still opens on the whole list.
  only?: number;
  /*
    Given the newly added values, says which other leads already have them,
    as warning lines. Shown before saving, then "Save anyway": one person can
    own two businesses with the same contacts (spec §7.5).
  */
  checkShared?: (added: string[]) => Promise<string[]>;
}

export function MultiValueCell({ values, kind, onChange, disabled, only, checkShared }: MultiValueCellProps) {
  const [open, setOpen] = useState(false);
  const [drafts, setDraftsRaw] = useState<string[]>(values);
  const [warnings, setWarnings] = useState<string[] | null>(null);
  const [checking, setChecking] = useState(false);

  // Any edit makes an earlier warning stale.
  const setDrafts: typeof setDraftsRaw = (next) => {
    setDraftsRaw(next);
    setWarnings(null);
  };

  // Each opening starts from what is saved, not from an abandoned edit.
  function toggle(next: boolean) {
    if (next) setDrafts(values.length ? values : ['']);
    setOpen(next);
  }

  // The first value inline, the rest counted; the full list on hover.
  const firstOnly = only !== undefined && values[only] ? (
    <span className="text-xs tabular-nums break-all">{values[only]}</span>
  ) : values.length ? (
    <span className="flex items-center justify-center gap-1 min-w-0" title={values.join('\n')}>
      <span className="text-xs truncate max-w-36 tabular-nums">{values[0]}</span>
      {values.length > 1 && <SoftBadge className="px-1.5">+{values.length - 1}</SoftBadge>}
    </span>
  ) : null;

  if (disabled) return firstOnly ?? EMPTY;

  const errors = contactErrors(kind, drafts);
  const filled = drafts.map((d) => d.trim()).filter(Boolean);
  const canSave = errors.every((e) => !e);

  async function save() {
    if (!canSave || checking) return;
    const changed = filled.join('\n') !== values.join('\n');
    const added = filled.filter((v) => !values.includes(v));
    // First Save with new values: look for other leads holding them.
    if (changed && added.length && checkShared && !warnings) {
      setChecking(true);
      try {
        const found = await checkShared(added);
        if (found.length) {
          setWarnings(found);
          return;
        }
      } catch {
        // The check is advice; if it fails, the save still goes ahead.
      } finally {
        setChecking(false);
      }
    }
    setOpen(false);
    if (changed) onChange(filled);
  }

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger
        className="w-full rounded px-1 py-0.5 hover:bg-accent transition-colors cursor-pointer"
        aria-label={kind === 'phone' ? 'Edit phone numbers' : 'Edit emails'}
      >
        {firstOnly ?? <span className="text-xs text-muted-foreground">{kind === 'phone' ? 'Add phone…' : 'Add email…'}</span>}
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {kind === 'phone' ? 'Phone numbers' : 'Emails'}
        </p>
        {drafts.map((d, i) => (
          <div key={i} className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Input
                value={d}
                autoFocus={i === drafts.length - 1}
                inputMode={kind === 'phone' ? 'numeric' : 'email'}
                placeholder={kind === 'phone' ? '98 765 432' : 'name@company.tn'}
                onChange={(e) => setDrafts((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
                className="h-8 text-xs"
              />
              <button
                type="button"
                onClick={() => setDrafts((all) => all.filter((_, j) => j !== i))}
                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Remove"
              >
                <X size={14} />
              </button>
            </div>
            {errors[i] && <p className="text-[11px] text-destructive">{errors[i]}</p>}
          </div>
        ))}
        {warnings?.map((w) => (
          <p key={w} className="text-[11px] text-amber-700">{w}</p>
        ))}
        <div className="flex items-center justify-between pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={() => setDrafts((all) => [...all, ''])}
            disabled={drafts.length >= 10}
          >
            <Plus size={13} /> Add another
          </Button>
          <Button type="button" size="sm" className="h-7 text-xs" onClick={save} disabled={!canSave || checking}>
            {warnings ? 'Save anyway' : 'Save'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Address ───────────────────────────────────────────────────────────────

interface AddressCellProps {
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}

/** A listed place, or whatever is typed when the place isn't listed (spec §7.3). */
export function AddressCell({ value, onChange, disabled }: AddressCellProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  function toggle(next: boolean) {
    if (next) setQuery('');
    setOpen(next);
  }

  if (disabled) return <TruncatedText value={value} className="text-xs truncate max-w-36 block" />;

  const visible = ADDRESSES.filter((a) => a.toLowerCase().includes(query.trim().toLowerCase()));
  const typed = query.trim();
  const exact = ADDRESSES.some((a) => a.toLowerCase() === typed.toLowerCase());

  function pick(next: string | null) {
    setOpen(false);
    if (next !== value) onChange(next);
  }

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger className="w-full rounded px-1 py-0.5 text-xs hover:bg-accent transition-colors cursor-pointer truncate">
        {value ?? <span className="text-muted-foreground">set address</span>}
      </PopoverTrigger>
      <PopoverContent className="w-60 p-1.5">
        <Input
          value={query}
          autoFocus
          placeholder="Search or type a place…"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !typed) return;
            const listed = ADDRESSES.find((a) => a.toLowerCase() === typed.toLowerCase());
            pick(listed ?? (visible.length === 1 ? visible[0]! : typed));
          }}
          className="h-8 text-xs mb-1"
        />
        <div className="max-h-56 overflow-y-auto">
          {typed && !exact && (
            <button type="button" onClick={() => pick(typed)} className="w-full rounded px-2 py-1.5 text-left text-xs hover:bg-accent">
              Use “{typed}”
            </button>
          )}
          {visible.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => pick(a)}
              className={cn('flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-accent', a === value && 'font-semibold')}
            >
              {a}
              {a === value && <Check size={12} />}
            </button>
          ))}
          {value && (
            <button type="button" onClick={() => pick(null)} className="w-full rounded px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent">
              Clear
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Meeting dates ─────────────────────────────────────────────────────────

interface MeetingDatesCellProps {
  dates: string[]; // YYYY-MM-DD, sorted
  onChange: (dates: string[]) => void;
  disabled?: boolean;
}

// The app's date format (DateCell's): 05 Nov 2026, whatever the browser locale.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const fmtDay = (d: string) => {
  const [y, m, day] = d.split('-');
  return `${day} ${MONTHS[Number(m) - 1]} ${y}`;
};

export function MeetingDatesCell({ dates, onChange, disabled }: MeetingDatesCellProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const last = dates[dates.length - 1];

  const summary = last ? (
    <span className="flex items-center justify-center gap-1" title={dates.map(fmtDay).join('\n')}>
      <span className="text-xs whitespace-nowrap tabular-nums">{fmtDay(last)}</span>
      {dates.length > 1 && <SoftBadge className="px-1.5">+{dates.length - 1}</SoftBadge>}
    </span>
  ) : null;

  if (disabled) return summary ?? EMPTY;

  function add() {
    if (!draft || dates.includes(draft)) return;
    onChange([...dates, draft].sort());
    setDraft('');
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="w-full rounded px-1 py-0.5 hover:bg-accent transition-colors cursor-pointer" aria-label="Meeting dates">
        {summary ?? (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarPlus size={12} /> add meeting
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Meeting dates</p>
        {dates.length === 0 && <p className="text-xs text-muted-foreground">No meetings yet.</p>}
        <ul className="space-y-1">
          {dates.map((d) => (
            <li key={d} className="flex items-center justify-between rounded bg-muted/60 px-2 py-1 text-xs tabular-nums">
              {fmtDay(d)}
              <button
                type="button"
                onClick={() => onChange(dates.filter((x) => x !== d))}
                className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                aria-label={`Remove ${fmtDay(d)}`}
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1.5 pt-1">
          <Input type="date" value={draft} onChange={(e) => setDraft(e.target.value)} className="h-8 text-xs" />
          <Button type="button" size="sm" className="h-8 text-xs" onClick={add} disabled={!draft || dates.includes(draft)}>
            Add
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Number of openings ────────────────────────────────────────────────────

interface OpeningsCellProps {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
  /** Closed won and still no number: the cell asks for it. */
  required?: boolean;
}

export function OpeningsCell({ value, onChange, disabled, required }: OpeningsCellProps) {
  const [draft, setDraft] = useState(value?.toString() ?? '');
  // A new saved value (or a rollback) replaces the draft — adjusted during
  // render, the pattern React recommends over an effect.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(value?.toString() ?? '');
  }

  if (disabled) return value ? <span className="text-xs font-semibold tabular-nums">{value}</span> : EMPTY;

  function commit() {
    const n = draft.trim() === '' ? null : Number(draft);
    if (n !== null && (!Number.isInteger(n) || n < 1)) {
      setDraft(value?.toString() ?? '');
      return;
    }
    if (n !== value) onChange(n);
  }

  return (
    <Input
      type="number"
      min={1}
      step={1}
      inputMode="numeric"
      value={draft}
      placeholder={required ? 'Required' : '—'}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      className={cn(
        'h-8 w-16 text-center text-xs tabular-nums',
        required && !value && 'border-amber-500/70 ring-1 ring-amber-500/40 placeholder:text-amber-600',
      )}
      aria-label="Number of openings"
    />
  );
}

// ─── Small read-only pieces ────────────────────────────────────────────────

export function CountCell({ value }: { value: number }) {
  return value ? <span className="text-xs font-semibold tabular-nums">{value}</span> : EMPTY;
}

export function AutoDateCell({ value }: { value: string | null }) {
  return <DateCell value={value} />;
}
