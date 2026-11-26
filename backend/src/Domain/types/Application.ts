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
  personId: string;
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
  commentCount: number;
}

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
