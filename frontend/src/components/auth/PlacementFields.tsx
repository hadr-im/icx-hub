// PlacementFields — step 2 of sign-up, shared by the email and Google flows.
//
// Collects where the applicant says they belong: position, department, and
// then their Team Leader (members only). Nothing here is granted; a VP
// confirms it before it takes effect, except for the posts the sign-up code
// covers.

import { Loader2 } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Field, PasswordInput } from '@/components/auth/AuthFormFields';
import {
  useDepartments,
  useTeamLeaders,
  usePositionAvailability,
} from '@/hooks/useSignupOptions';
import { cn } from '@/lib/utils';
import { departmentBrand, type DepartmentCode } from '@/lib/departmentBrand';
import type { UserRole } from '@/types/auth';
import type { Department, PlacementValue } from '@/types/signup';
import { canSwitchDepartment, isPrivileged } from '@/types/auth';

/*
  What the applicant picks, which is not quite a role.

  "Manager" is a Team Leader in Business Development (spec §4). It is offered
  as a position of its own rather than as "Team Leader" plus "BD", because a
  BD applicant thinks of themselves as a manager, and because it lets each
  position say which departments it belongs in: Member and Team Leader exist
  only in IGV and IGT, Manager only in BD. Nobody can then assemble a
  "BD member", which the server would refuse anyway.
*/
type Position = 'MEMBER' | 'TEAM_LEADER' | 'MANAGER' | 'VP' | 'LCP' | 'ADMIN';

const POSITIONS: { value: Position; label: string; role: UserRole }[] = [
  { value: 'MEMBER', label: 'Member', role: 'MEMBER' },
  { value: 'TEAM_LEADER', label: 'Team Leader', role: 'TEAM_LEADER' },
  { value: 'MANAGER', label: 'Manager (Business Development)', role: 'TEAM_LEADER' },
  { value: 'VP', label: 'Vice President', role: 'VP' },
  { value: 'LCP', label: 'LC President', role: 'LCP' },
  { value: 'ADMIN', label: 'Admin', role: 'ADMIN' },
];

// The departments each position can belong to. Empty = none (LC-wide).
const POSITION_DEPARTMENTS: Record<Position, readonly DepartmentCode[]> = {
  MEMBER: ['IGV', 'IGT'],
  TEAM_LEADER: ['IGV', 'IGT'],
  MANAGER: ['BD'],
  VP: ['IGV', 'IGT', 'BD'],
  LCP: [],
  ADMIN: [],
};

// Sentinel for "I don't know yet" — Select cannot hold a null value.
const NO_TEAM_LEADER = '__none__';

// Department label: artwork on the left when there is any, name in its colour.
function DepartmentOption({ code, name }: { code: DepartmentCode; name: string }) {
  const brand = departmentBrand(code);
  return (
    <span className="flex items-center gap-2.5">
      {brand?.logo ? (
        <img src={brand.logo} alt="" className="h-5 w-5 shrink-0 object-contain" />
      ) : (
        // BD has no artwork; a dot in its colour keeps the rows aligned.
        <span className="flex h-5 w-5 shrink-0 items-center justify-center">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: brand?.color }} />
        </span>
      )}
      <span className="text-[15px] font-semibold" style={brand ? { color: brand.color } : undefined}>
        {name}
      </span>
      {brand && (
        <span className="truncate text-xs font-normal text-muted-foreground">{brand.fullName}</span>
      )}
    </span>
  );
}

interface PlacementFieldsProps {
  value: PlacementValue;
  onChange: (next: PlacementValue) => void;
  // Field-level messages, keyed by the PlacementValue field they belong to
  errors?: Partial<Record<keyof PlacementValue, string>>;
}

export function PlacementFields({ value, onChange, errors = {} }: PlacementFieldsProps) {
  const {
    data: departments = [],
    isLoading: loadingDepartments,
    isError: departmentsFailed,
    refetch: refetchDepartments,
  } = useDepartments();
  const { data: positions } = usePositionAvailability();
  const { data: teamLeaders = [], isLoading: loadingTeamLeaders } = useTeamLeaders(
    value.requestedRole === 'MEMBER' ? value.requestedDepartmentId || null : null,
  );

  const deptById = (id: string): Department | undefined => departments.find((d) => d.id === id);
  const deptByCode = (code: DepartmentCode): Department | undefined =>
    departments.find((d) => d.code === code);

  // Which position the stored role + department add up to.
  const position: Position | '' = (() => {
    if (!value.requestedRole) return '';
    if (value.requestedRole === 'TEAM_LEADER') {
      return deptById(value.requestedDepartmentId)?.code === 'BD' ? 'MANAGER' : 'TEAM_LEADER';
    }
    return value.requestedRole as Position;
  })();

  /*
    A position that cannot be granted is dropped rather than offered and then
    refused on submit (spec §4). LCP and Admin are one per installation; VP
    is one per department, so it stays while any department is without one.

    While the lookup is in flight nothing is hidden: briefly showing a taken
    post is corrected by the server, but briefly hiding a free one looks like
    the post does not exist.
  */
  const someDepartmentNeedsAVp = departments.length === 0 || departments.some((d) => !d.hasVp);
  const available = POSITIONS.filter((p) => {
    if (p.value === 'LCP') return !positions?.lcpTaken;
    if (p.value === 'ADMIN') return !positions?.adminTaken;
    if (p.value === 'VP') return someDepartmentNeedsAVp;
    return true;
  });

  const allowedDepartments = position ? POSITION_DEPARTMENTS[position] : [];
  const departmentOptions = departments.filter((d) => allowedDepartments.includes(d.code));
  // A department that already has a VP is a dead end for someone applying as one.
  const vpTaken = (d: Department) => position === 'VP' && d.hasVp;

  /*
    Choosing a position resets what no longer fits it. A Manager can only be
    in BD, so the department is filled in for them; an LCP or Admin belongs
    to none, so any department already chosen is dropped rather than left as
    a value the server would reject.
  */
  function handlePositionChange(next: Position): void {
    const role = POSITIONS.find((p) => p.value === next)!.role;
    const allowed = POSITION_DEPARTMENTS[next];

    let departmentId = value.requestedDepartmentId;
    if (allowed.length === 0) departmentId = '';
    else if (allowed.length === 1) departmentId = deptByCode(allowed[0]!)?.id ?? '';
    else if (!allowed.includes(deptById(departmentId)?.code as DepartmentCode)) departmentId = '';

    onChange({
      ...value,
      requestedRole: role,
      requestedDepartmentId: departmentId,
      requestedTeamLeaderId: role === 'MEMBER' ? value.requestedTeamLeaderId : null,
      setupCode: isPrivileged(role) ? value.setupCode : '',
    });
  }

  // A new department invalidates the Team Leader picked under the old one.
  function handleDepartmentChange(departmentId: string): void {
    onChange({ ...value, requestedDepartmentId: departmentId, requestedTeamLeaderId: null });
  }

  const showDepartment = !!position && !canSwitchDepartment(value.requestedRole as UserRole);
  // A Manager's department is decided by the position, so it is shown fixed.
  const departmentFixed = position === 'MANAGER';

  return (
    <div className="flex flex-col gap-4">
      {/*
        Position comes first: the department field depends on it. An LCP is
        asked for no department, and a Manager can only be in BD.
      */}
      <Field id="role" label="Your position" error={errors.requestedRole}>
        <Select
          value={position}
          onValueChange={(val) => val && handlePositionChange(val as Position)}
        >
          <SelectTrigger id="role" className="w-full">
            <SelectValue placeholder="Select your position">
              {(val) => POSITIONS.find((p) => p.value === val)?.label ?? 'Select your position'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {available.map((p) => (
              <SelectItem key={p.value} value={p.value} label={p.label}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {showDepartment && (
        <Field id="department" label="Department" error={errors.requestedDepartmentId}>
          {loadingDepartments ? (
            <div className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              Loading departments…
            </div>
          ) : departmentsFailed ? (
            // Never strand the form on a dead lookup: the whole sign-up
            // depends on this list, so offer a way out.
            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/40 px-3 py-2">
              <p className="text-[13px] text-destructive">Couldn't load departments.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetchDepartments()}>
                Retry
              </Button>
            </div>
          ) : departmentFixed ? (
            <div className="flex h-9 items-center rounded-lg border border-border bg-muted/40 px-3">
              {(() => {
                const d = deptById(value.requestedDepartmentId);
                return d ? <DepartmentOption code={d.code} name={d.name} /> : null;
              })()}
            </div>
          ) : (
            <Select
              value={value.requestedDepartmentId}
              onValueChange={(val) => val && handleDepartmentChange(val)}
            >
              <SelectTrigger id="department" className="w-full">
                <SelectValue placeholder="Select your department">
                  {(val) => {
                    const d = deptById(String(val ?? ''));
                    return d ? <DepartmentOption code={d.code} name={d.name} /> : 'Select your department';
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {departmentOptions.map((d, i) => (
                  <SelectItem
                    key={d.id}
                    value={d.id}
                    label={d.name}
                    disabled={vpTaken(d)}
                    // Faint hairline between options (not above the first one)
                    className={cn('py-2.5', i > 0 && 'border-t border-border/50')}
                  >
                    <DepartmentOption code={d.code} name={d.name} />
                    {vpTaken(d) && (
                      <span className="ml-auto text-xs text-muted-foreground">has a VP</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      )}

      {/* Member: which Team Leader they report to */}
      {value.requestedRole === 'MEMBER' && value.requestedDepartmentId && (
        <Field id="teamLeader" label="Your Team Leader" error={errors.requestedTeamLeaderId}>
          {loadingTeamLeaders ? (
            <div className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              Loading team leaders…
            </div>
          ) : (
            <>
              <Select
                value={value.requestedTeamLeaderId ?? NO_TEAM_LEADER}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    requestedTeamLeaderId: val === NO_TEAM_LEADER ? null : (val as string),
                  })
                }
              >
                <SelectTrigger id="teamLeader" className="w-full">
                  <SelectValue>
                    {(val) =>
                      !val || val === NO_TEAM_LEADER
                        ? "I don't know yet"
                        : (teamLeaders.find((tl) => tl.id === val)?.fullName ?? String(val))
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {teamLeaders.map((tl) => (
                    <SelectItem key={tl.id} value={tl.id} label={tl.fullName}>
                      {tl.fullName}
                    </SelectItem>
                  ))}
                  <SelectItem value={NO_TEAM_LEADER} label="I don't know yet">
                    I don't know yet
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {teamLeaders.length === 0
                  ? 'No team leaders in this department yet — your VP will assign you to one.'
                  : 'Not sure? Leave it and your VP will assign you.'}
              </p>
            </>
          )}
        </Field>
      )}

      {/*
        The sign-up code stands in for an approval these posts cannot be
        given: nobody sits above a VP, an LCP or an Admin to approve them.
      */}
      {isPrivileged(value.requestedRole) && (
        <Field id="setupCode" label="Sign-up code" error={errors.setupCode}>
          <PasswordInput
            id="setupCode"
            placeholder="Enter the sign-up code"
            autoComplete="off"
            aria-invalid={!!errors.setupCode}
            value={value.setupCode}
            onChange={(e) => onChange({ ...value, setupCode: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
