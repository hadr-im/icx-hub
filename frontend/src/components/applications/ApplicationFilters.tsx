// Filters for the EXPA pages, synced to the URL like the CRM's: debounced
// search (name, EP id, application id, email, opportunity provider), status,
// and the product for IGT, which runs two.

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/components/filters/FilterSelect';
import type { ApplicationFilters as Filters } from '@/types/application';
import { cn } from '@/lib/utils';

const KEYS = ['search', 'status', 'product'];
const IGT_PRODUCTS = [
  { value: 'GTA', label: 'GTa' },
  { value: 'GTE', label: 'GTe' },
];

interface Props {
  statuses: { value: string; label: string }[];
  showProduct: boolean;
  onFiltersChange: (f: Filters) => void;
}

export function ApplicationFilters({ statuses, showProduct, onFiltersChange }: Props) {
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const search = params.get('search') ?? undefined;
  const status = params.get('status') ?? undefined;
  const product = params.get('product') ?? undefined;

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
    onFiltersChange({ search, status, product });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  const set = (key: string, value: string | undefined) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });

  const active = !!(search || status || product);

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
      <FilterSelect value={status} onChange={(v) => set('status', v)} options={statuses} allLabel="All statuses" className="w-auto min-w-36 border-0" />
      {showProduct && (
        <FilterSelect value={product} onChange={(v) => set('product', v)} options={IGT_PRODUCTS} allLabel="All products" className="w-auto min-w-32 border-0" />
      )}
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
