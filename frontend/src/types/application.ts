// Incoming applications from EXPA (spec §11), as the API sends them.

import type { LeadProduct } from './lead';

export interface Application {
  id: string;
  departmentCode: 'IGV' | 'IGT';
  product: LeadProduct;
  // Null for a manual applicant with no EXPA account
  personId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  // EXPA link that opens the CV (redirects to a fresh download)
  cvUrl: string | null;
  homeLc: string | null;
  homeMc: string | null;
  homeMcCountry: string | null;
  opportunityId: string | null;
  opportunityTitle: string | null;
  organisation: string | null;
  // GV only: "On the Map", "Green Leaders"…
  project: string | null;
  backgrounds: string[];
  status: string;
  appliedAt: string;
  dateApproved: string | null;
  dateRealized: string | null;
  experienceStartDate: string | null;
  experienceEndDate: string | null;
  assignedMember: { id: string; fullName: string } | null;
  assignedAt: string | null;
  tracking: ApplicationTracking;
  // Added by hand for the offline process
  manual: boolean;
  // Manual applicant: the EXPA applicant it was linked to
  linkedTo: { id: string; fullName: string } | null;
  // EXPA applicant: the manual applicant linked to it
  linkedManual: { id: string; fullName: string } | null;
  commentCount: number;
}

export interface ApplicationPage {
  data: Application[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApplicationFilters {
  search?: string;
  status?: string;
  product?: string;
  project?: string;
  // Home MC and LC, as stored
  country?: string;
  lc?: string;
  // YYYY-MM-DD, inclusive
  approvedFrom?: string;
  approvedTo?: string;
  // Applicants: when they applied, YYYY-MM-DD inclusive
  appliedFrom?: string;
  appliedTo?: string;
}

export interface ApplicationFilterOptions {
  countries: { name: string; country: string | null; count: number }[];
  lcs: { name: string; mc: string | null; count: number }[];
  projects: { name: string; count: number }[];
}

// What the assigned member ticks (spec §11). Technical interview and task
// are GT's; the introduction video is GV's.
export interface ApplicationTracking {
  contacted: boolean;
  processGroup: boolean;
  moralInterview: boolean;
  technicalInterview: boolean;
  task: boolean;
  introVideo: boolean;
  notes: string | null;
}

export interface ManualApplicantPayload {
  fullName?: string;
  phone?: string | null;
  email?: string | null;
  cvUrl?: string | null;
  homeLc?: string | null;
  opportunityTitle?: string | null;
  product?: 'GTA' | 'GTE';
  memberId?: string | null;
}

