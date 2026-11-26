import { DepartmentCode, Product } from '../enums/Department';

/** An application as the sync takes it from EXPA, already normalised. */
export interface ExpaApplication {
  id: string;
  product: Product;
  personId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  cvUrl: string | null;
  homeLcId: string | null;
  homeLc: string | null;
  homeMc: string | null;
  homeMcCountry: string | null;
  nationalityIds: string[];
  opportunityId: string | null;
  opportunityTitle: string | null;
  organisation: string | null;
  project: string | null;
  backgrounds: string[];
  status: string;
  appliedAt: Date;
  dateApproved: Date | null;
  dateRealized: Date | null;
  experienceStartDate: Date | null;
  experienceEndDate: Date | null;
  expaUpdatedAt: Date | null;
}

/** What is stored, plus our own fields. */
export interface ApplicationRecord {
  id: string;
  departmentCode: DepartmentCode;
  product: Product;
  // Null for a manual applicant with no EXPA account yet.
  personId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  cvUrl: string | null;
  homeLc: string | null;
  homeMc: string | null;
  homeMcCountry: string | null;
  opportunityId: string | null;
  opportunityTitle: string | null;
  organisation: string | null;
  project: string | null;
  backgrounds: string[];
  status: string;
  appliedAt: Date;
  dateApproved: Date | null;
  dateRealized: Date | null;
  experienceStartDate: Date | null;
  experienceEndDate: Date | null;
  assignedMember: { id: string; fullName: string } | null;
  assignedAt: Date | null;
  tracking: ApplicationTracking;
  // Comments on this row, plus those on its linked manual applicant.
  commentCount: number;
  // Added by hand for the offline process (spec §11).
  manual: boolean;
  // Manual applicant: the EXPA application it is linked to, if any.
  linkedTo: { id: string; fullName: string } | null;
  // EXPA applicant: the manual applicant linked to it, if any.
  linkedManual: { id: string; fullName: string } | null;
}

/** A manual applicant as entered (spec §11). */
export interface ManualApplicantInput {
  departmentId: string;
  product: Product;
  fullName: string;
  phone: string | null;
  email: string | null;
  cvUrl: string | null;
  homeLc: string | null;
  opportunityTitle: string | null;
  assignedMemberId: string | null;
  addedById: string;
}

/** What linking overwrites on the EXPA applicant, kept so Unlink can restore it. */
export interface PreLinkState {
  assignedMemberId: string | null;
  assignedAt: string | null;
  tracking: ApplicationTracking;
}

/** Manual applicants show this status until linked. */
export const OFFLINE_STATUS = 'offline';

/*
  What the assigned member ticks while the applicant is in process (spec §11).
  Technical interview and task belong to GT, the introduction video to GV;
  the others to both.
*/
export interface ApplicationTracking {
  contacted: boolean;
  processGroup: boolean;
  moralInterview: boolean;
  technicalInterview: boolean;
  task: boolean;
  introVideo: boolean;
  notes: string | null;
}

export const GT_ONLY_TRACKING = ['technicalInterview', 'task'] as const;
export const GV_ONLY_TRACKING = ['introVideo'] as const;

export interface ApplicationComment {
  id: string;
  applicationId: string;
  author: { id: string; fullName: string; avatarUrl: string | null };
  body: string;
  createdAt: Date;
}

/** Approved page: approved and everything after it. */
export const APPROVED_STATUSES = ['approved', 'realized', 'finished', 'completed'] as const;

export const PRODUCT_LABEL: Record<Product, string> = {
  [Product.GV]: 'GV',
  [Product.GTA]: 'GTa',
  [Product.GTE]: 'GTe',
};
