import { IApplicationRepository } from '../../../Domain/abstracts/IApplicationRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { AccountStatus } from '../../../Domain/enums/AccountStatus';
import { CRM_DEPARTMENTS, DepartmentCode } from '../../../Domain/enums/Department';
import { canSwitchDepartment, UserRole } from '../../../Domain/enums/UserRole';
import { APPROVED_STATUSES, ApplicationComment, ApplicationRecord } from '../../../Domain/types/Application';
import { AppError } from '../../errors/AppError';

export interface ApplicationCaller {
  id: string;
  role: UserRole;
  departmentId: string | null;
}

export interface ApplicationListOptions {
  search?: string;
  status?: string;
  product?: string;
  country?: string;
  lc?: string;
  project?: string;
  approvedFrom?: string; // YYYY-MM-DD
  approvedTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ApplicationPage {
  data: ApplicationRecord[];
  total: number;
  page: number;
  pageSize: number;
}

/*
  The Applicants and Approved pages (spec §11). Read from the synced copy;
  the only things written here are ours: the member following an approved EP,
  and comments on it.

  | Page        | Member | TL   | VP   | LCP | Admin | BD |
  |-------------|--------|------|------|-----|-------|----|
  | Applicants  | view   | view | view | any | any   | —  |   (until approved)
  | Approved    | —      | dept | dept | any | any   | —  |
  | assign      | —      | dept | dept | any | any   | —  |
*/
export class ApplicationUseCase {
  constructor(
    private readonly repo: IApplicationRepository,
    private readonly auth: IAuthRepository,
  ) {}

  async listApplicants(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'applicants');
    // Once approved, an EP moves to the Approved page: listed once, not twice.
    return this.page(departmentId, o, undefined, APPROVED_STATUSES);
  }

  /** The Country / LC / Project choices for one of the two pages. */
  async filterOptions(caller: ApplicationCaller, code: string, page: 'applicants' | 'approved') {
    const departmentId = await this.department(caller, code, page);
    return page === 'approved'
      ? this.repo.filterOptions({ departmentId, statuses: APPROVED_STATUSES })
      : this.repo.filterOptions({ departmentId, excludeStatuses: APPROVED_STATUSES });
  }

  async listApproved(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'approved');
    if (o.status && !(APPROVED_STATUSES as readonly string[]).includes(o.status)) {
      return { data: [], total: 0, page: 1, pageSize: o.pageSize ?? 50 };
    }
    return this.page(departmentId, o, APPROVED_STATUSES);
  }

  /*
    Who follows an approved EP. The department's TLs and VP choose, and the
    LCP and Admin for the department they have selected; it must be an
    active member, TL or VP of the EP's department. null clears it.
  */
  async assignMember(caller: ApplicationCaller, id: string, memberId: string | null): Promise<ApplicationRecord> {
    const app = await this.loadApproved(caller, id);
    const own = caller.departmentId ? await this.auth.findDepartmentCode(caller.departmentId) : null;
    const manages =
      canSwitchDepartment(caller.role) ||
      ((caller.role === UserRole.TEAM_LEADER || caller.role === UserRole.VP) && own === app.departmentCode);
    if (!manages) throw new AppError('Only team leaders, VPs, the LCP and the Admin assign members', 403);
    const departmentId = await this.auth.findDepartmentIdByCode(app.departmentCode);

    if (memberId) {
      const m = await this.auth.findById(memberId);
      const ok =
        !!m &&
        !m.isDisabled &&
        m.status === AccountStatus.ACTIVE &&
        m.departmentId === departmentId &&
        [UserRole.MEMBER, UserRole.TEAM_LEADER, UserRole.VP].includes(m.role);
      if (!ok) throw new AppError(`Choose an active member of ${app.departmentCode}`, 400);
    }
    return this.repo.assignMember(id, memberId);
  }

  async listComments(caller: ApplicationCaller, id: string): Promise<ApplicationComment[]> {
    await this.loadApproved(caller, id);
    return this.repo.listComments(id);
  }

  async addComment(caller: ApplicationCaller, id: string, body: string): Promise<ApplicationComment> {
    await this.loadApproved(caller, id);
    const text = body.trim();
    if (!text) throw new AppError('Write something first', 400);
    return this.repo.addComment(id, caller.id, text);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async page(
    departmentId: string,
    o: ApplicationListOptions,
    statuses?: readonly string[],
    excludeStatuses?: readonly string[],
  ): Promise<ApplicationPage> {
    const page = Math.max(1, o.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, o.pageSize ?? 50));
    const { data, total } = await this.repo.list({
      departmentId,
      statuses,
      excludeStatuses,
      status: o.status?.toLowerCase(),
      product: o.product?.toUpperCase(),
      country: o.country,
      lc: o.lc,
      project: o.project,
      approvedFrom: this.day(o.approvedFrom, 'start'),
      approvedTo: this.day(o.approvedTo, 'end'),
      search: o.search?.trim() || undefined,
      page,
      pageSize,
    });
    return { data, total, page, pageSize };
  }

  // A calendar day as UTC bounds, like the dashboards' periods.
  private day(value: string | undefined, edge: 'start' | 'end'): Date | undefined {
    if (!value) return undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError('Dates must look like 2026-11-26', 400);
    return new Date(value + (edge === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z'));
  }

  private async department(caller: ApplicationCaller, code: string, page: 'applicants' | 'approved'): Promise<string> {
    const upper = code.toUpperCase() as DepartmentCode;
    if (!CRM_DEPARTMENTS.includes(upper)) throw new AppError('Only IGV and IGT have applicants', 404);

    if (!canSwitchDepartment(caller.role)) {
      const own = caller.departmentId ? await this.auth.findDepartmentCode(caller.departmentId) : null;
      if (own !== upper) throw new AppError(`You can't view ${upper}'s ${page}`, 403);
      if (page === 'approved' && caller.role === UserRole.MEMBER) {
        throw new AppError('The Approved page is for team leaders and VPs', 403);
      }
    }
    const id = await this.auth.findDepartmentIdByCode(upper);
    if (!id) throw new AppError('That department does not exist', 404);
    return id;
  }

  // An approved-or-beyond application the caller may see on the Approved page.
  private async loadApproved(caller: ApplicationCaller, id: string): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app || !(APPROVED_STATUSES as readonly string[]).includes(app.status)) {
      throw new AppError('Application not found', 404);
    }
    await this.department(caller, app.departmentCode, 'approved');
    return app;
  }
}
