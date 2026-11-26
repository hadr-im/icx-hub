// Filters for a CRM view, synced to the URL so a filtered view can be shared
// and survives a refresh. Search is debounced 300 ms; it matches the customer
// name, and any phone or email.

import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { FilterBar } from '@/components/filters/FilterBar';
import { ADDRESSES, LEAD_FIELDS, LEAD_STATUSES } from '@/lib/leadOptions';
import type { LeadField, LeadFilters as Filters, LeadOwner, LeadStatus } from '@/types/lead';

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
  // Page buttons at the right end of the row (e.g. Add lead).
  actions?: ReactNode;
  // Off for a VP's own CRM: their leads skip validation.
  showValidation?: boolean;
}

export function LeadFilters({ onFiltersChange, owners, actions, showValidation = true }: LeadFiltersProps) {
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

  const filters = (
    <>
      {owners && (
        <FilterSelect
          value={ownerLeft ? LEFT : ownerId}
          onChange={setOwner}
          options={ownerOptions}
          allLabel="All members"
          className="w-auto min-w-36"
        />
      )}
      <FilterSelect value={status} onChange={(v) => setParam('status', v)} options={LEAD_STATUSES} allLabel="All statuses" className="w-auto min-w-36" />
      <FilterSelect value={field} onChange={(v) => setParam('field', v)} options={LEAD_FIELDS} allLabel="All fields" className="w-auto min-w-32" />
      {showValidation && (
        <FilterSelect value={validated} onChange={(v) => setParam('validated', v)} options={VALIDATION} allLabel="Any validation" className="w-auto min-w-36" />
      )}
      <FilterSelect value={address} onChange={(v) => setParam('address', v)} options={ADDRESSES} allLabel="All addresses" className="w-auto min-w-36" />
    </>
  );

  return (
    <FilterBar
      idPrefix="leads"
      search={searchInput}
      onSearchChange={setSearchInput}
      placeholder="Search by name, phone or email…"
      filters={filters}
      hasActiveFilters={hasActive}
      onClearFilters={clearFilters}
      actions={actions}
    />
  );
}
