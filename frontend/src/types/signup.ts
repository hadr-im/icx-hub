// Signup + approval types
// Mirrors backend/src/Application/dtos/auth/SignupDto.ts,
//         backend/src/Application/use-cases/user/AccountApprovalUseCase.ts

import type { AccountStatus, AuthUser, UserRole } from './auth';
import type { DepartmentCode } from '@/lib/departmentBrand';

export interface Department {
  id: string;
  name: string;
  code: DepartmentCode;
  // Whether this department already has a VP
  hasVp: boolean;
}

export interface TeamLeaderOption {
  id: string;
  fullName: string;
}

/*
  Step 2 of the signup form: where in the organisation the applicant says they
  belong. Nothing here is granted — a VP confirms it before it takes effect.
*/
export interface PlacementValue {
  requestedDepartmentId: string;
  // Empty string = nothing picked yet
  requestedRole: UserRole | '';
  // null = "I don't know yet", filled in by the approving VP
  requestedTeamLeaderId: string | null;
  /*
    Required for VP, LCP and Admin (spec §5). Nobody sits above those posts
    to approve them, so this code stands in for the approval and lets the
    account through immediately.
  */
  setupCode: string;
}

export const EMPTY_PLACEMENT: PlacementValue = {
  requestedDepartmentId: '',
  requestedRole: '',
  requestedTeamLeaderId: null,
  setupCode: '',
};

// POST /auth/signup
export interface SignupPayload {
  email: string;
  password: string;
  fullName: string;
  // Exactly 8 digits
  phone: string;
  requestedRole: UserRole;
  // Null for an LCP or Admin, who oversee every department and belong to none.
  requestedDepartmentId: string | null;
  requestedTeamLeaderId?: string | null;
  setupCode?: string;
}

// POST /auth/complete-signup
export interface CompleteGoogleSignupPayload {
  setupToken: string;
  // Exactly 8 digits — Google does not supply one, so step 2 asks
  phone: string;
  requestedRole: UserRole;
  // Null for an LCP or Admin, who oversee every department and belong to none.
  requestedDepartmentId: string | null;
  requestedTeamLeaderId?: string | null;
  setupCode?: string;
}

/*
  What signup returns.

  `accessToken` is present only when the account is already usable (a VP,
  LCP or Admin with a valid sign-up code) — the server issues the session as part of signup, so
  the user goes straight into the app rather than back to the login page.
  Pending accounts come back without one.
*/
export interface SignupResponse {
  user: AuthUser;
  accessToken?: string;
}

// What a VP asked for, as shown in the approval queue
export interface RequestedAccess {
  role: UserRole | null;
  departmentId: string | null;
  teamLeaderId: string | null;
}

// A row in GET /users/pending
export interface PendingAccount {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  status: AccountStatus;
  requested: RequestedAccess | null;
  createdAt: string;
}

// Body of POST /users/:id/approve — omit a field to keep what was requested
export interface ApprovalOverrides {
  role?: UserRole;
  teamLeaderId?: string | null;
}
