import {
  ApplicationComment,
  ApplicationRecord,
  ApplicationTracking,
  ExpaApplication,
  ManualApplicantInput,
  PreLinkState,
} from '../types/Application';

export interface ApplicationListQuery {
  departmentId: string;
  /** Only these EXPA statuses (the Approved page). */
  statuses?: readonly string[];
  /** Leave these out (Applicants: everything the Approved page shows). */
  excludeStatuses?: readonly string[];
  status?: string;
  product?: string;
  /** Home MC, as stored ("AIESEC in Egypt"). */
  country?: string;
  /** Home LC, as stored. */
  lc?: string;
  /** GV project ("On the Map"). */
  project?: string;
  /** true: only manual applicants; false: only EXPA ones; absent: both. */
  manual?: boolean;
  /** Manual list: linked (true) or still waiting (false). */
  linked?: boolean;
  /** Link dialog: EXPA applicants no manual applicant is linked to yet. */
  withoutLinkedManual?: boolean;
  /** Order by name instead of newest first. */
  byName?: boolean;
  /** My Applicants: leave out manual applicants already linked to EXPA. */
  hideLinkedManual?: boolean;
  /** Only applicants assigned to this member (My Applicants). */
  assignedMemberId?: string;
  /** Approval date between these, inclusive. */
  approvedFrom?: Date;
  approvedTo?: Date;
  /** Application date between these, inclusive. */
  appliedFrom?: Date;
  appliedTo?: Date;
  search?: string;
  page: number;
  pageSize: number;
}

/** What the filter dropdowns offer, from the rows the page could show. */
export interface ApplicationFilterOptions {
  countries: { name: string; country: string | null; count: number }[];
  lcs: { name: string; mc: string | null; count: number }[];
  projects: { name: string; count: number }[];
}

export interface IApplicationRepository {
  filterOptions(
    scope: Pick<ApplicationListQuery, 'departmentId' | 'statuses' | 'excludeStatuses'>,
  ): Promise<ApplicationFilterOptions>;

  count(): Promise<number>;

  /** The newest EXPA updated_at we hold: the sync's watermark. */
  newestExpaUpdate(): Promise<Date | null>;

  /** Which of these ids are already stored. */
  existingIds(ids: string[]): Promise<Set<string>>;

  /** Inserts new applications and refreshes EXPA's fields on known ones. */
  upsertMany(apps: (ExpaApplication & { departmentId: string })[]): Promise<void>;

  markNotified(ids: string[]): Promise<void>;

  list(query: ApplicationListQuery): Promise<{ data: ApplicationRecord[]; total: number }>;
  findById(id: string): Promise<ApplicationRecord | null>;
  assignMember(id: string, memberId: string | null): Promise<ApplicationRecord>;
  updateTracking(id: string, changes: Partial<ApplicationTracking>): Promise<ApplicationRecord>;

  /** Comments on several rows at once (an EXPA applicant and its linked manual one). */
  listComments(applicationIds: string[]): Promise<ApplicationComment[]>;

  createManual(id: string, input: ManualApplicantInput): Promise<ApplicationRecord>;
  updateManual(id: string, changes: Partial<Omit<ManualApplicantInput, 'departmentId' | 'addedById'>>): Promise<ApplicationRecord>;
  delete(id: string): Promise<void>;

  /*
    Links a manual applicant to an EXPA one in one transaction: the EXPA
    applicant keeps `pre` for Unlink and takes `apply` (the manual one's
    member and tracking); the manual one points at it.
  */
  link(
    expaId: string,
    manualId: string,
    pre: PreLinkState,
    apply: { assignedMemberId: string | null; assignedAt: Date | null; tracking: ApplicationTracking },
  ): Promise<ApplicationRecord>;
  /** Reverses link(): the EXPA applicant gets `restore` back, the manual one is freed. */
  unlink(expaId: string, manualId: string, restore: PreLinkState | null): Promise<ApplicationRecord>;
  preLinkState(expaId: string): Promise<PreLinkState | null>;
  addComment(applicationId: string, authorId: string, body: string): Promise<ApplicationComment>;
}
