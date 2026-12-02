import { DepartmentCode, Product } from '../enums/Department';
import { UserRole } from '../enums/UserRole';
import { ClosingStatus, ImportantNote, LeadField, LeadStatus } from '../enums/Lead';

export interface PersonRef {
  id: string;
  fullName: string;
}

/*
  A lead as the repository hands it back: every column, plus who owns it,
  which department it is in and how many comments it has, so a use case
  never needs a second query to decide what someone may do with it.
*/
export interface LeadRecord {
  id: string;
  departmentId: string;
  departmentCode: DepartmentCode;
  owner: PersonRef & { isDisabled: boolean; role: UserRole };

  customerName: string;
  nameKey: string;
  field: LeadField;
  product: Product | null;
  address: string | null;
  // In display order, as the member typed them.
  phones: string[];
  emails: string[];

  validated: boolean;
  validatedAt: Date | null;
  validatedBy: PersonRef | null;

  status: LeadStatus;
  firstContactAt: Date | null;
  coldCall: boolean;
  coldEmail: boolean;
  linkedin: boolean;
  meetingDates: Date[];
  meetingsOutput: string | null;
  importantNote: ImportantNote | null;
  notes: string | null;
  closingStatus: ClosingStatus | null;
  closingDate: Date | null;
  openings: number | null;

  commentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** A contact already held by another lead, and whose lead it is. */
export interface ContactConflict {
  kind: 'PHONE' | 'EMAIL';
  value: string;
  leadId: string;
  customerName: string;
  departmentCode: DepartmentCode;
  ownerId: string;
  ownerName: string;
  ownerRole: UserRole;
  /** The name being entered is the same as this lead's (set by the check). */
  sameName?: boolean;
}

/** A lead whose name is the same as, or close to, the one being entered. */
export interface SimilarLead {
  leadId: string;
  customerName: string;
  departmentCode: DepartmentCode;
  ownerId: string;
  ownerName: string;
  ownerRole: UserRole;
  identical: boolean;
}

export interface LeadComment {
  id: string;
  leadId: string;
  author: PersonRef & { avatarUrl: string | null };
  body: string;
  createdAt: Date;
}
