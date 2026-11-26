// Filters for a CRM view, synced to the URL so a filtered view can be shared
// and survives a refresh. Search is debounced 300 ms; it matches the customer
// name, and any phone or email.

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { ADDRESSES, LEAD_FIELDS, LEAD_STATUSES } from '@/lib/leadOptions';
import type { LeadField, LeadFilters as Filters, LeadOwner, LeadStatus } from '@/types/lead';
import { cn } from '@/lib/utils';

const VALIDATION = [
  { value: 'true', label: 'Validated' },
  { value: 'false', label: 'Waiting for validation' },
];

const LEFT = '__left__';
const FILTER_KEYS = ['search', 'status', 'field', 'validated', 'ownerId', 'ownerLeft', 'address'];

interface LeadFiltersProps {
  onFiltersChange: (filters: Filters) => void;
  // Department views: filter by whose lead it is, or by owners who left.
  owners?: LeadOwner[];
}

export function LeadFilters({ onFiltersChange, owners }: LeadFiltersProps) {
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');

  const status = (params.get('status') as LeadStatus | null) ?? undefined;
  const field = (params.get('field') as LeadField | null) ?? undefined;
  const validated = (params.get('validated') as 'true' | 'false' | null) ?? undefined;
  const search = params.get('search') ?? undefined;
  const ownerId = params.get('ownerId') ?? undefined;
  const ownerLeft = params.get('ownerLeft') === 'true' ? ('true' as const) : undefined;
  const address = params.get('address') ?? undefined;

  useEffect(() => {
    const timer = setTimeout(() => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        if (searchInput.trim()) next.set('search', searchInput.trim());
        else next.delete('search');
        return next;
      }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, setParams]);

  useEffect(() => {
    onFiltersChange({ search, status, field, validated, ownerId, ownerLeft, address });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  function setParam(key: string, value: string | undefined) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  }

  const hasActive = !!(search || status || field || validated || ownerId || ownerLeft || address);

  // Clears this bar's own keys only: the page may keep others in the URL
  // (Team CRM's chosen member).
  function clearFilters() {
    setSearchInput('');
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      FILTER_KEYS.forEach((k) => next.delete(k));
      return next;
    });
  }

  const leavers = owners?.filter((o) => o.isDisabled) ?? [];
  const ownerOptions = owners
    ? [
        ...(leavers.length ? [{ value: LEFT, label: `Left the team (${leavers.reduce((n, o) => n + o.leadCount, 0)})` }] : []),
        ...owners.map((o) => ({ value: o.id, label: `${o.fullName}${o.isDisabled ? ' (left)' : ''} · ${o.leadCount}` })),
      ]
    : [];

  function setOwner(value: string | undefined) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('ownerId');
      next.delete('ownerLeft');
      if (value === LEFT) next.set('ownerLeft', 'true');
      else if (value) next.set('ownerId', value);
      return next;
    });
  }

  const filtersList = (
    <>
      {owners && (
        <FilterSelect
          value={ownerLeft ? LEFT : ownerId}
          onChange={setOwner}
          options={ownerOptions}
          allLabel="All members"
          className="w-auto min-w-36 border-0"
        />
      )}
      <FilterSelect value={status} onChange={(v) => setParam('status', v)} options={LEAD_STATUSES} allLabel="All statuses" className="w-auto min-w-36 border-0" />
      <FilterSelect value={field} onChange={(v) => setParam('field', v)} options={LEAD_FIELDS} allLabel="All fields" className="w-auto min-w-32 border-0" />
      <FilterSelect value={validated} onChange={(v) => setParam('validated', v)} options={VALIDATION} allLabel="Any validation" className="w-auto min-w-36 border-0" />
      <FilterSelect value={address} onChange={(v) => setParam('address', v)} options={ADDRESSES} allLabel="All addresses" className="w-auto min-w-36 border-0" />
      <div
        className={cn(
          'transition-all duration-300 ease-in-out overflow-hidden flex items-center',
          hasActive ? 'w-8 opacity-100 ml-1' : 'w-0 opacity-0 ml-0',
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={clearFilters}
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          title="Clear filters"
          tabIndex={hasActive ? 0 : -1}
        >
          <X size={16} />
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex flex-wrap items-center gap-2 bg-card">
      <div className="relative flex-1 min-w-45">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search by name, phone or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-9 pl-9 text-xs rounded-full bg-muted border-0 focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <div className="hidden md:flex flex-wrap items-center gap-2">{filtersList}</div>

      <div className="flex md:hidden">
        <Sheet>
          <SheetTrigger
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'h-9 w-9 p-0 text-xs bg-muted border-0 rounded-full relative hover:bg-muted/80',
            })}
            aria-label="Open filters"
          >
            <SlidersHorizontal size={16} className="text-foreground" />
            {hasActive && <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-sidebar-primary" />}
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl p-5">
            <SheetHeader className="mb-4 p-0 text-left">
              <SheetTitle className="text-sm font-semibold">Filters</SheetTitle>
              <SheetDescription className="sr-only">Filter leads</SheetDescription>
            </SheetHeader>
            <div className="flex flex-wrap items-center gap-2">{filtersList}</div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
