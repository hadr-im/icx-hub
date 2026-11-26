// Filters for the EXPA pages, synced to the URL like the CRM's:
//   search (name, EP id, application id, email, provider) · status ·
//   country, then that country's LC · project (IGV) or product (IGT) ·
//   approval date range.
// The country, LC and project lists come from the department's own rows,
// so every choice finds someone.

import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { FilterBar } from '@/components/filters/FilterBar';
import { DateRangeFilter } from '@/components/filters/DateRangeFilter';
import { useApplicationFilterOptions } from '@/hooks/useApplications';
import type { ApplicationFilters as Filters } from '@/types/application';

const KEYS = ['search', 'status', 'product', 'project', 'country', 'lc', 'approvedFrom', 'approvedTo', 'appliedFrom', 'appliedTo'];
const IGT_PRODUCTS = [
  { value: 'GTA', label: 'GTa' },
  { value: 'GTE', label: 'GTe' },
];

// "AIESEC in Egypt" reads as "Egypt" in a country list.
const countryLabel = (mc: string) => mc.replace(/^AIESEC in\s+/i, '');

interface Props {
  code: 'IGV' | 'IGT';
  page: 'applicants' | 'approved';
  statuses: { value: string; label: string }[];
  onFiltersChange: (f: Filters) => void;
  // Page buttons at the right end of the search row.
  actions?: ReactNode;
}

export function ApplicationFilters({ code, page, statuses, onFiltersChange, actions }: Props) {
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const get = (k: string) => params.get(k) ?? undefined;
  const filters_: Filters = {
    search: get('search'),
    status: get('status'),
    product: get('product'),
    project: get('project'),
    country: get('country'),
    lc: get('lc'),
    approvedFrom: get('approvedFrom'),
    approvedTo: get('approvedTo'),
    appliedFrom: get('appliedFrom'),
    appliedTo: get('appliedTo'),
  };

  const { data: options } = useApplicationFilterOptions(code.toLowerCase(), page);
  const countries = (options?.countries ?? []).map((c) => ({ value: c.name, label: `${countryLabel(c.name)} (${c.count})` }));
  const lcs = (options?.lcs ?? [])
    .filter((l) => l.mc === filters_.country)
    .map((l) => ({ value: l.name, label: `${l.name} (${l.count})` }));
  const projects = (options?.projects ?? []).map((p) => ({ value: p.name, label: `${p.name} (${p.count})` }));

  useEffect(() => {
    const t = setTimeout(() => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchInput.trim()) next.set('search', searchInput.trim());
          else next.delete('search');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, setParams]);

  useEffect(() => {
    onFiltersChange(filters_);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  const set = (changes: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      return next;
    });

  const active = KEYS.some((k) => params.has(k));

  function clearAll() {
    setSearchInput('');
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      KEYS.forEach((k) => next.delete(k));
      return next;
    });
  }

  const filters = (
    <>
      <FilterSelect value={filters_.status} onChange={(v) => set({ status: v })} options={statuses} allLabel="All statuses" className="w-auto min-w-32" />
      {code === 'IGT' ? (
        <FilterSelect value={filters_.product} onChange={(v) => set({ product: v })} options={IGT_PRODUCTS} allLabel="All products" className="w-auto min-w-32" />
      ) : (
        <FilterSelect value={filters_.project} onChange={(v) => set({ project: v })} options={projects} allLabel="All projects" className="w-auto min-w-32" />
      )}
      {/* A new country starts with every LC of it. */}
      <FilterSelect value={filters_.country} onChange={(v) => set({ country: v, lc: undefined })} options={countries} allLabel="All countries" className="w-auto min-w-32" />
      {filters_.country && (
        <FilterSelect value={filters_.lc} onChange={(v) => set({ lc: v })} options={lcs} allLabel="All LCs" className="w-auto min-w-32" />
      )}
      {/* Applicants are not approved yet: they filter by when they applied. */}
      {page === 'applicants' ? (
        <DateRangeFilter
          from={filters_.appliedFrom}
          to={filters_.appliedTo}
          onChange={({ from, to }) => set({ appliedFrom: from, appliedTo: to })}
          label="Applied date"
        />
      ) : (
        <DateRangeFilter
          from={filters_.approvedFrom}
          to={filters_.approvedTo}
          onChange={({ from, to }) => set({ approvedFrom: from, approvedTo: to })}
          label="Approval date"
        />
      )}
    </>
  );

  return (
    <FilterBar
      idPrefix="applications"
      search={searchInput}
      onSearchChange={setSearchInput}
      placeholder="Search by name, EP id, email or provider…"
      filters={filters}
      hasActiveFilters={active}
      onClearFilters={clearAll}
      actions={actions}
    />
  );
}
