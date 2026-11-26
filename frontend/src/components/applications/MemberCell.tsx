// Who follows an applicant / approved EP: the outgoing app's member picker
// for those who assign, the same chip read-only for everyone else.

import { UserPlus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { initialsFor } from '@/components/layout/UserAvatar';
import { DateCell } from '@/components/crm/cells/DateCell';
import type { Application } from '@/types/application';

export interface Member {
  id: string;
  fullName: string;
}

// The member's initials in a small blue disc, as on the outgoing app's Approved page.
function Initials({ name }: { name: string }) {
  return (
    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-aiesec-blue/10 text-aiesec-blue font-semibold text-[9px]">
      {initialsFor(name)}
    </span>
  );
}

/*
  Who follows the EP, and since when. The department's TLs and VP pick from
  a compact select (the outgoing app's member picker); everyone else sees
  the same chip without the menu.
*/
export function MemberCell({
  app,
  members,
  canAssign,
  onAssign,
}: {
  app: Application;
  members: Member[];
  canAssign: boolean;
  onAssign: (memberId: string | null) => void;
}) {
  const since = app.assignedAt ? (
    <span className="text-[10px] text-muted-foreground">
      on <DateCell value={app.assignedAt} />
    </span>
  ) : null;
  const current = app.assignedMember;

  if (!canAssign) {
    return current ? (
      <span className="flex flex-col items-center gap-0.5">
        <span className="inline-flex h-7 max-w-48 items-center gap-1.5 rounded-lg border px-2">
          <Initials name={current.fullName} />
          <span className="truncate text-xs font-medium text-foreground">{current.fullName}</span>
        </span>
        {since}
      </span>
    ) : (
      <span className="text-muted-foreground text-xs">—</span>
    );
  }

  return (
    <span className="flex flex-col items-center gap-0.5">
      <Select value={current?.id ?? ''} onValueChange={(v) => onAssign(!v || v === '__none__' ? null : String(v))}>
        <SelectTrigger
          className="h-7 w-auto min-w-40 max-w-48 border rounded-lg px-2.5 gap-1.5 bg-transparent focus:ring-1 focus:ring-aiesec-blue/30"
          aria-label="Assigned member"
        >
          {current ? (
            <div className="flex items-center gap-1.5 overflow-hidden flex-1 min-w-0">
              <Initials name={current.fullName} />
              <span className="truncate text-xs font-medium text-foreground">{current.fullName}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-muted-foreground flex-1">
              <UserPlus size={12} strokeWidth={1.8} />
              <span className="text-xs">Assign</span>
            </div>
          )}
        </SelectTrigger>
        <SelectContent className="w-auto! min-w-40">
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id} label={m.fullName}>
              <div className="flex items-center gap-2">
                <Initials name={m.fullName} />
                <span className="text-sm">{m.fullName}</span>
              </div>
            </SelectItem>
          ))}
          {members.length === 0 && (
            <div className="px-3 py-3 text-xs text-muted-foreground text-center">No members found</div>
          )}
          {current && (
            <SelectItem value="__none__" label="Unassign">
              <span className="text-sm text-muted-foreground">Unassign</span>
            </SelectItem>
          )}
        </SelectContent>
      </Select>
      {since}
    </span>
  );
}
