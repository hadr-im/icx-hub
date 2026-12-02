import { Product } from '../enums/Department';
import { ClosingStatus, ImportantNote, LeadField, LeadStatus } from '../enums/Lead';
import { ContactConflict, LeadComment, LeadRecord, SimilarLead } from '../types/Lead';

/** A contact, normalised, ready to store. */
export interface ContactInput {
  value: string;
  normalized: string;
}

export interface NewLead {
  departmentId: string;
  ownerId: string;
  customerName: string;
  nameKey: string;
  field: LeadField;
  product: Product | null;
  address: string | null;
  phones: ContactInput[];
  emails: ContactInput[];
}

/*
  A partial change to a lead. Only the keys present are written. The use
  case has already decided which may change and filled in the automatic
  ones (first contact date, closing date), so the repository applies it as
  given.
*/
export interface LeadChanges {
  customerName?: string;
  nameKey?: string;
  field?: LeadField;
  product?: Product | null;
  address?: string | null;
  // When present, the lead's contacts of that kind are replaced wholesale.
  phones?: ContactInput[];
  emails?: ContactInput[];

  status?: LeadStatus;
  statusChangedAt?: Date;
  firstContactAt?: Date;
  coldCall?: boolean;
  coldEmail?: boolean;
  coldEmailAt?: Date | null;
  linkedin?: boolean;
  linkedinAt?: Date | null;
  meetingDates?: Date[];
  meetingsOutput?: string | null;
  importantNote?: ImportantNote | null;
  notes?: string | null;
  closingStatus?: ClosingStatus | null;
  closingDate?: Date;
  openings?: number | null;
}

export interface LeadListQuery {
  ownerId?: string;
  departmentId?: string;
  search?: string;
  status?: LeadStatus;
  field?: LeadField;
  validated?: boolean;
  /** A listed place or a typed one; matched whole, case ignored. */
  address?: string;
  /** Only leads whose owner has left (account disabled), for reassignment. */
  ownerLeft?: boolean;
  page: number;
  pageSize: number;
}

/** Someone who owns leads in a department, for the member filter. */
export interface LeadOwnerSummary {
  id: string;
  fullName: string;
  isDisabled: boolean;
  leadCount: number;
}

export interface LeadPage {
  data: LeadRecord[];
  total: number;
  /** Of `total`, how many were contacted (the funnel's rule, all time). */
  contacted: number;
}

export interface ILeadRepository {
  create(lead: NewLead): Promise<LeadRecord>;
  findById(id: string): Promise<LeadRecord | null>;
  list(query: LeadListQuery): Promise<LeadPage>;
  update(id: string, changes: LeadChanges): Promise<LeadRecord>;
  setValidation(id: string, validated: boolean, byUserId: string): Promise<LeadRecord>;

  /*
    Contacts already held by some other lead. `excludeLeadId` leaves out the
    lead being edited, so it never collides with its own numbers.
  */
  findContactConflicts(
    phones: string[],
    emails: string[],
    excludeLeadId?: string,
  ): Promise<ContactConflict[]>;

  /** Leads whose name is identical or close to this one (spec §7.5). */
  findSimilarNames(nameKey: string, excludeLeadId?: string): Promise<SimilarLead[]>;

  /** Everyone owning at least one lead in the department, leavers included. */
  listOwners(departmentId: string): Promise<LeadOwnerSummary[]>;

  /** Ids of a person's leads in a department. */
  findIdsByOwner(ownerId: string, departmentId: string): Promise<string[]>;

  /** Hands leads to a new owner. Returns how many moved. */
  reassign(leadIds: string[], toOwnerId: string): Promise<number>;

  /** Removes a lead with its contacts and comments, freeing its phones and emails. */
  delete(id: string): Promise<void>;

  listComments(leadId: string): Promise<LeadComment[]>;
  addComment(leadId: string, authorId: string, body: string): Promise<LeadComment>;
}
