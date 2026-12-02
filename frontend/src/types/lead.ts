// The CRM's shapes, as the API sends and accepts them (spec §7).

import type { DepartmentCode } from '@/lib/departmentBrand';

export type LeadStatus = 'STRANGER' | 'CONTACTED' | 'INTERESTED' | 'SIGNED' | 'REJECTED' | 'NEXT_SALES_PEAK';

export type LeadField =
  | 'COMPANY' | 'STARTUP' | 'TRAINING_CENTER' | 'STORE' | 'AGENCY' | 'PRIVATE_UNIVERSITY'
  | 'NGO' | 'GYM' | 'PUBLIC_ORG' | 'ART_CLUB' | 'SCHOOL' | 'CULTURAL_CENTER';

export type ImportantNote =
  | 'RESPONSIBLE_NOT_THERE' | 'UNSURE_NEEDS_ANOTHER_MEETING' | 'WRONG_NUMBER' | 'NO_BUDGET'
  | 'DID_NOT_PICK_UP' | 'NOT_INTERESTED';

export type ClosingStatus = 'CLOSED_WON' | 'CLOSED_LOST' | 'CLOSING_WITHOUT_CONTINUING';

export type LeadProduct = 'GV' | 'GTA' | 'GTE';

export interface Lead {
  id: string;
  departmentCode: DepartmentCode;
  owner: { id: string; fullName: string; isDisabled: boolean };

  customerName: string;
  field: LeadField;
  // None for BD's own sales leads.
  product: LeadProduct | null;
  address: string | null;
  phones: string[];
  emails: string[];

  validated: boolean;
  // False for a VP's own leads: nothing to validate.
  needsValidation: boolean;
  // Validated, or owned by a VP: tracking can be filled in.
  trackingOpen: boolean;
  validatedAt: string | null;
  validatedBy: { id: string; fullName: string } | null;

  status: LeadStatus;
  firstContactAt: string | null;
  coldCall: boolean;
  coldEmail: boolean;
  linkedin: boolean;
  meetingDates: string[]; // YYYY-MM-DD
  meetingsCount: number;
  meetingsOutput: string | null;
  importantNote: ImportantNote | null;
  notes: string | null;
  closingStatus: ClosingStatus | null;
  closingDate: string | null;
  openings: number | null;

  commentCount: number;
  createdAt: string;
  updatedAt: string;

  permissions: {
    canEdit: boolean;
    canValidate: boolean;
    canComment: boolean;
    // Only once the owner has left, for the department's TL or VP.
    canReassign: boolean;
    // The owner, while unvalidated.
    canDelete: boolean;
  };
}

export interface LeadPage {
  data: Lead[];
  total: number;
  // Of total, how many were contacted (the funnel's rule, all time).
  contacted: number;
  page: number;
  pageSize: number;
}

export interface LeadFilters {
  search?: string;
  status?: LeadStatus;
  field?: LeadField;
  validated?: 'true' | 'false';
  address?: string;
  // Department views only
  ownerId?: string;
  ownerLeft?: 'true';
}

export interface LeadOwner {
  id: string;
  fullName: string;
  isDisabled: boolean;
  leadCount: number;
}

export interface CreateLeadPayload {
  customerName: string;
  field: LeadField;
  product?: LeadProduct;
  address?: string | null;
  phones: string[];
  emails: string[];
}

// A partial update: absent keys are left alone, null clears.
export type UpdateLeadPayload = Partial<{
  customerName: string;
  field: LeadField;
  product: LeadProduct;
  address: string | null;
  phones: string[];
  emails: string[];
  status: LeadStatus;
  coldCall: boolean;
  coldEmail: boolean;
  linkedin: boolean;
  meetingDates: string[];
  meetingsOutput: string | null;
  importantNote: ImportantNote | null;
  notes: string | null;
  closingStatus: ClosingStatus | null;
  openings: number | null;
}>;

export interface ContactConflict {
  kind: 'PHONE' | 'EMAIL';
  value: string;
  leadId: string;
  customerName: string;
  departmentCode: DepartmentCode;
  ownerId: string;
  ownerName: string;
  ownerRole: string;
  // The name being entered is this lead's too.
  sameName?: boolean;
}

export interface SimilarLead {
  leadId: string;
  customerName: string;
  departmentCode: DepartmentCode;
  ownerId: string;
  ownerName: string;
  ownerRole: string;
  identical: boolean;
}

export interface DuplicateCheckResult {
  // Leads sharing a phone or email: a warning, the save may go ahead.
  contacts: ContactConflict[];
  similar: SimilarLead[];
}

export interface LeadComment {
  id: string;
  leadId: string;
  author: { id: string; fullName: string; avatarUrl: string | null };
  body: string;
  createdAt: string;
}
