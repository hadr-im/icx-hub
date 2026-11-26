import { IApplicationRepository } from '../../../Domain/abstracts/IApplicationRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { AccountStatus } from '../../../Domain/enums/AccountStatus';
import { CRM_DEPARTMENTS, DepartmentCode } from '../../../Domain/enums/Department';
import { canSwitchDepartment, UserRole } from '../../../Domain/enums/UserRole';
import {
  APPROVED_STATUSES,
  ApplicationComment,
  ApplicationRecord,
  ApplicationTracking,
  GT_ONLY_TRACKING,
  GV_ONLY_TRACKING,
} from '../../../Domain/types/Application';
import { Product } from '../../../Domain/enums/Department';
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
  | assign      | —      | dept | dept | any | any   | —  |   (Applicants and Approved)
  | My Applic.  | own    | own  | own  | —   | —     | —  |   (assigned to them)
  | tracking    | own    | own  | own  | —   | —     | —  |   (the assigned member only)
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

  /*
    My Applicants: the applicants assigned to the caller, until approval —
    from then on they are on the Approved page.
  */
  async listMine(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'applicants');
    return this.page(departmentId, o, undefined, APPROVED_STATUSES, caller.id);
  }

  /*
    The assigned member's tracking (spec §11). Only they tick it, as only a
    lead's owner edits the lead; everyone who sees the applicant sees it.
    A field that does not belong to the product is refused rather than kept.
  */
  async updateTracking(
    caller: ApplicationCaller,
    id: string,
    changes: Partial<ApplicationTracking>,
  ): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app) throw new AppError('Application not found', 404);
    if (app.assignedMember?.id !== caller.id) {
      throw new AppError('Only the member this applicant is assigned to tracks them', 403);
    }

    const clean: Partial<ApplicationTracking> = {};
    const flags = ['contacted', 'processGroup', 'moralInterview', 'technicalInterview', 'task', 'introVideo'] as const;
    for (const f of flags) {
      if (changes[f] === undefined) continue;
      if (typeof changes[f] !== 'boolean') throw new AppError(`${f} must be true or false`, 400);
      const gtOnly = (GT_ONLY_TRACKING as readonly string[]).includes(f);
      const gvOnly = (GV_ONLY_TRACKING as readonly string[]).includes(f);
      if ((gtOnly && app.product === Product.GV) || (gvOnly && app.product !== Product.GV)) {
        throw new AppError(`${f} does not apply to ${app.product === Product.GV ? 'GV' : 'GT'} applicants`, 400);
      }
      clean[f] = changes[f];
    }
    if (changes.notes !== undefined) {
      if (changes.notes !== null && typeof changes.notes !== 'string') throw new AppError('notes must be text', 400);
      const text = changes.notes?.trim() ?? '';
      if (text.length > 5000) throw new AppError('Notes are limited to 5000 characters', 400);
      clean.notes = text || null;
    }
    if (Object.keys(clean).length === 0) return app;
    return this.repo.updateTracking(id, clean);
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
    Who follows an applicant, from Applicants through Approved — one
    assignment, so a member keeps their EP once it is approved. The
    department's TLs and VP choose, and the LCP and Admin for the department
    they have selected; it must be an active member, TL or VP of the EP's
    department. null clears it.
  */
  async assignMember(caller: ApplicationCaller, id: string, memberId: string | null): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app) throw new AppError('Application not found', 404);
    await this.department(caller, app.departmentCode, 'applicants');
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

  // Comments: anyone who can see the applicant, on Applicants or Approved.
  async listComments(caller: ApplicationCaller, id: string): Promise<ApplicationComment[]> {
    await this.loadVisible(caller, id);
    return this.repo.listComments(id);
  }

  async addComment(caller: ApplicationCaller, id: string, body: string): Promise<ApplicationComment> {
    await this.loadVisible(caller, id);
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
    assignedMemberId?: string,
  ): Promise<ApplicationPage> {
    const page = Math.max(1, o.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, o.pageSize ?? 50));
    const { data, total } = await this.repo.list({
      departmentId,
      statuses,
      excludeStatuses,
      assignedMemberId,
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

  /*
    An application the caller may see where it is listed: Approved for an
    approved-or-beyond one (not members), Applicants for the rest.
  */
  private async loadVisible(caller: ApplicationCaller, id: string): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app) throw new AppError('Application not found', 404);
    const approved = (APPROVED_STATUSES as readonly string[]).includes(app.status);
    await this.department(caller, app.departmentCode, approved ? 'approved' : 'applicants');
    return app;
  }
}
