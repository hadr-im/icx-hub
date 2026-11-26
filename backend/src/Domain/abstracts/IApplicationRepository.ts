import { ApplicationComment, ApplicationRecord, ApplicationTracking, ExpaApplication } from '../types/Application';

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
  /** Only applicants assigned to this member (My Applicants). */
  assignedMemberId?: string;
  /** Approval date between these, inclusive. */
  approvedFrom?: Date;
  approvedTo?: Date;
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

  listComments(applicationId: string): Promise<ApplicationComment[]>;
  addComment(applicationId: string, authorId: string, body: string): Promise<ApplicationComment>;
}
