/*
  Mirrors the Prisma enum. The domain layer owns its own copy so nothing
  above Infrastructure has to import from @prisma/client.
*/
export enum UserRole {
  MEMBER = 'MEMBER',
  TEAM_LEADER = 'TEAM_LEADER',
  VP = 'VP',
  LCP = 'LCP',
  ADMIN = 'ADMIN',
}

/** Roles that see across the whole LC rather than one department. */
export const LC_WIDE_ROLES: readonly UserRole[] = [UserRole.LCP, UserRole.ADMIN];

export function isLcWide(role: UserRole | undefined | null): boolean {
  return !!role && LC_WIDE_ROLES.includes(role);
}

/**
 * Roles that need the privileged sign-up code (spec §5).
 */
export const PRIVILEGED_ROLES: readonly UserRole[] = [UserRole.VP, UserRole.LCP, UserRole.ADMIN];

export function isPrivileged(role: UserRole | undefined | null): boolean {
  return !!role && PRIVILEGED_ROLES.includes(role);
}
