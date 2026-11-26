// MemberPicker — choose whose CRM (and, later, whose dashboard) to look at.
// The outgoing app's picker, with each person's position beside their name
// and leavers marked, since their leads are the ones waiting to be handed on.

import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSearchInput,
  SelectTrigger,
  SelectValue,
  matchesQuery,
} from '@/components/ui/select';
import { SEARCH_THRESHOLD } from '@/components/filters/FilterSelect';
import { Skeleton } from '@/components/ui/skeleton';
import { SoftBadge } from '@/components/ui/soft-badge';
import { cn } from '@/lib/utils';

export interface PickerMember {
  id: string;
  fullName: string;
  // Short position label: "VP", "TL", "Member"
  position: string;
  left?: boolean;
}

interface MemberPickerProps {
  members: PickerMember[];
  isLoading?: boolean;
  selectedId: string | null;
  onSelect: (memberId: string) => void;
  placeholder?: string;
  className?: string;
}

export function MemberPicker({
  members,
  isLoading = false,
  selectedId,
  onSelect,
  placeholder = 'Select a member…',
  className,
}: MemberPickerProps) {
  const [query, setQuery] = useState('');
  const showSearch = members.length > SEARCH_THRESHOLD;
  const visible = query ? members.filter((m) => matchesQuery(m.fullName, query)) : members;

  if (isLoading) return <Skeleton className={cn('h-9 w-60', className)} />;

  return (
    <Select
      value={selectedId ?? ''}
      onValueChange={(val) => val && onSelect(String(val))}
      onOpenChange={(open) => { if (!open) setQuery(''); }}
    >
      <SelectTrigger
        id="member-picker"
        className={cn(
          'transition-all duration-300 ease-in-out',
          !className && 'w-60',
          selectedId && 'bg-sidebar-primary text-sidebar-primary-foreground border-sidebar-primary focus:ring-0',
          className,
        )}
      >
        <SelectValue placeholder={placeholder}>
          {(val) => (val ? (members.find((m) => m.id === val)?.fullName ?? val) : placeholder)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-72 w-auto! min-w-(--anchor-width)">
        {showSearch && <SelectSearchInput value={query} onChange={setQuery} placeholder="Search members…" />}

        {visible.map((m) => (
          <SelectItem key={m.id} value={m.id} label={m.fullName}>
            <span className="flex w-full items-center justify-between gap-3">
              <span className={cn(m.left && 'text-muted-foreground')}>{m.fullName}</span>
              {m.left ? (
                <SoftBadge tone="amber" className="text-[10px] px-1.5">Left</SoftBadge>
              ) : (
                <span className="text-[11px] text-muted-foreground">{m.position}</span>
              )}
            </span>
          </SelectItem>
        ))}

        {visible.length === 0 && (
          <div className="px-3 py-4 text-sm text-muted-foreground text-center">
            {query ? `Nothing matches “${query}”` : 'No members found'}
          </div>
        )}
      </SelectContent>
    </Select>
  );
}
