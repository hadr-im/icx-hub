// Auth types (mirrors backend DTOs and UserMapper.toResponse())
// Keep in sync with:
//   backend/src/Application/dtos/auth/*.ts
//   backend/src/Application/mappers/UserMapper.ts

// Mirrors backend/src/Domain/enums/UserRole.ts 
export type UserRole = 'MEMBER' | 'TEAM_LEADER' | 'VP' | 'LCP' | 'ADMIN';

/*
  An LCP has a VP's authority over whichever department they are currently
  supervising, so every permission check that asks "is this a VP?" means
  "VP or above". Routing it through one helper keeps a new privileged role
  from having to be remembered in a dozen separate comparisons.
*/
export function isVpLevel(role: UserRole | undefined): boolean {
  return role === 'VP' || role === 'LCP' || role === 'ADMIN';
}

/*
  Roles that oversee the whole LC rather than one department. They carry a
  departmentId only to say which one they are currently looking at, which is
  why they can change it and nobody else can.
*/
export function canSwitchDepartment(role: UserRole | undefined): boolean {
  return role === 'LCP' || role === 'ADMIN';
}

// The admin area belongs to whoever owns the installation.
export function isAdmin(role: UserRole | undefined): boolean {
  return role === 'ADMIN';
}

/*
  Roles that need the sign-up code (spec §5): for these the code IS the
  approval, since nobody sits above them to give one.
*/
export function isPrivileged(role: UserRole | '' | undefined): boolean {
  return role === 'VP' || role === 'LCP' || role === 'ADMIN';
}

const ROLE_LABELS: Record<UserRole, string> = {
  MEMBER: 'Member',
  TEAM_LEADER: 'Team Leader',
  VP: 'Vice President',
  LCP: 'LC President',
  ADMIN: 'Admin',
};

/*
  How a role is named. A Team Leader in Business Development is a "Manager"
  (spec §4): the same role and the same permissions, but BD has no members,
  so there is no team to lead and the title would be wrong.
*/
export function roleLabel(role: UserRole | null | undefined, departmentCode?: string | null): string {
  if (!role) return '';
  if (role === 'TEAM_LEADER' && departmentCode === 'BD') return 'Manager';
  return ROLE_LABELS[role];
}

// Mirrors backend/src/Domain/enums/AuthProvider.ts
export type AuthProvider = 'LOCAL' | 'GOOGLE';

// Mirrors backend/src/Domain/enums/AccountStatus.ts
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';

// The user object stored in AuthContext.
 // Only auth-essential fields 

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  provider: AuthProvider;
  departmentId: string | null;
  teamLeaderId: string | null;
  avatarUrl: string | null;
  phone: string | null;
  // Only ACTIVE accounts can reach an authenticated screen, but the field is
  // carried so the UI never has to guess.
  status: AccountStatus;
}

// Shape returned by the backend on POST /auth/login and GET /auth/google/callback 
export interface AuthTokens {
  accessToken: string;
  user: AuthUser;
}

// Request payload types (one per auth endpoint, mirroring backend DTOs)

// POST /auth/login (mirrors LoginDto)
export interface LoginPayload {
  email: string;
  password: string;
}


// Signup payloads live in ./signup.ts alongside the rest of the signup flow.

// POST /auth/forgot-password (mirrors ForgotPasswordDto)
export interface ForgotPasswordPayload {
  email: string;
}

// POST /auth/reset-password (mirrors ResetPasswordDto)
// otp: exactly 6 chars
// newPassword: min 8 chars
 
export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}
