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
  product: Product;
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
  product?: Product;
  address?: string | null;
  // When present, the lead's contacts of that kind are replaced wholesale.
  phones?: ContactInput[];
  emails?: ContactInput[];

  status?: LeadStatus;
  firstContactAt?: Date;
  coldCall?: boolean;
  coldEmail?: boolean;
  linkedin?: boolean;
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
  page: number;
  pageSize: number;
}

export interface LeadPage {
  data: LeadRecord[];
  total: number;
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

  listComments(leadId: string): Promise<LeadComment[]>;
  addComment(leadId: string, authorId: string, body: string): Promise<LeadComment>;
}
