// Filters for the EXPA pages, synced to the URL like the CRM's:
//   search (name, EP id, application id, email, provider) · status ·
//   country, then that country's LC · project (IGV) or product (IGT) ·
//   approval date range.
// The country, LC and project lists come from the department's own rows,
// so every choice finds someone.

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { DateRangeFilter } from '@/components/filters/DateRangeFilter';
import { useApplicationFilterOptions } from '@/hooks/useApplications';
import type { ApplicationFilters as Filters } from '@/types/application';
import { cn } from '@/lib/utils';

const KEYS = ['search', 'status', 'product', 'project', 'country', 'lc', 'approvedFrom', 'approvedTo'];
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
}

export function ApplicationFilters({ code, page, statuses, onFiltersChange }: Props) {
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const get = (k: string) => params.get(k) ?? undefined;
  const filters: Filters = {
    search: get('search'),
    status: get('status'),
    product: get('product'),
    project: get('project'),
    country: get('country'),
    lc: get('lc'),
    approvedFrom: get('approvedFrom'),
    approvedTo: get('approvedTo'),
  };

  const { data: options } = useApplicationFilterOptions(code.toLowerCase(), page);
  const countries = (options?.countries ?? []).map((c) => ({ value: c.name, label: `${countryLabel(c.name)} (${c.count})` }));
  const lcs = (options?.lcs ?? [])
    .filter((l) => l.mc === filters.country)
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
    onFiltersChange(filters);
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

  return (
    <div className="flex flex-wrap items-center gap-2 bg-card">
      <div className="relative flex-1 min-w-45">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search by name, EP id, email or provider..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-9 pl-9 text-xs rounded-full bg-muted border-0 focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <FilterSelect value={filters.status} onChange={(v) => set({ status: v })} options={statuses} allLabel="All statuses" className="w-auto min-w-32 border-0" />

      {code === 'IGT' ? (
        <FilterSelect value={filters.product} onChange={(v) => set({ product: v })} options={IGT_PRODUCTS} allLabel="All products" className="w-auto min-w-32 border-0" />
      ) : (
        <FilterSelect value={filters.project} onChange={(v) => set({ project: v })} options={projects} allLabel="All projects" className="w-auto min-w-32 border-0" />
      )}

      {/* A new country starts with every LC of it. */}
      <FilterSelect value={filters.country} onChange={(v) => set({ country: v, lc: undefined })} options={countries} allLabel="All countries" className="w-auto min-w-32 border-0" />
      {filters.country && (
        <FilterSelect value={filters.lc} onChange={(v) => set({ lc: v })} options={lcs} allLabel="All LCs" className="w-auto min-w-32 border-0" />
      )}

      <DateRangeFilter
        from={filters.approvedFrom}
        to={filters.approvedTo}
        onChange={({ from, to }) => set({ approvedFrom: from, approvedTo: to })}
        label="Approval date"
      />

      <div className={cn('transition-all duration-300 overflow-hidden flex items-center', active ? 'w-8 opacity-100' : 'w-0 opacity-0')}>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          title="Clear filters"
          tabIndex={active ? 0 : -1}
          onClick={() => {
            setSearchInput('');
            setParams((prev) => {
              const next = new URLSearchParams(prev);
              KEYS.forEach((k) => next.delete(k));
              return next;
            });
          }}
        >
          <X size={16} />
        </Button>
      </div>
    </div>
  );
}
