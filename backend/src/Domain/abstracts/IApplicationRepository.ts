import { ApplicationComment, ApplicationRecord, ExpaApplication } from '../types/Application';

export interface ApplicationListQuery {
  departmentId: string;
  /** Only these EXPA statuses (the Approved page). */
  statuses?: readonly string[];
  /** Leave these out (Applicants: everything the Approved page shows). */
  excludeStatuses?: readonly string[];
  status?: string;
  product?: string;
  search?: string;
  page: number;
  pageSize: number;
}

export interface IApplicationRepository {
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

  listComments(applicationId: string): Promise<ApplicationComment[]>;
  addComment(applicationId: string, authorId: string, body: string): Promise<ApplicationComment>;
}
