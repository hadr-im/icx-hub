// Incoming applications from EXPA (spec §11), as the API sends them.

import type { LeadProduct } from './lead';

export interface Application {
  id: string;
  departmentCode: 'IGV' | 'IGT';
  product: LeadProduct;
  personId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  homeLc: string | null;
  homeMc: string | null;
  homeMcCountry: string | null;
  opportunityId: string | null;
  opportunityTitle: string | null;
  organisation: string | null;
  backgrounds: string[];
  status: string;
  appliedAt: string;
  dateApproved: string | null;
  dateRealized: string | null;
  experienceStartDate: string | null;
  experienceEndDate: string | null;
  assignedMember: { id: string; fullName: string } | null;
  assignedAt: string | null;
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
}
