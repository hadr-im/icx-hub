import { IApplicationRepository } from '../../../Domain/abstracts/IApplicationRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { AccountStatus } from '../../../Domain/enums/AccountStatus';
import { CRM_DEPARTMENTS, DepartmentCode } from '../../../Domain/enums/Department';
import { canSwitchDepartment, UserRole } from '../../../Domain/enums/UserRole';
import { randomUUID } from 'crypto';
import { ApplicationListQuery } from '../../../Domain/abstracts/IApplicationRepository';
import {
  APPROVED_STATUSES,
  ApplicationComment,
  ApplicationRecord,
  ApplicationTracking,
  GT_ONLY_TRACKING,
  GV_ONLY_TRACKING,
  ManualApplicantInput,
  PreLinkState,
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
  appliedFrom?: string; // YYYY-MM-DD
  appliedTo?: string;
  page?: number;
  pageSize?: number;
}

/** What the Add / Edit dialog of a manual applicant sends. */
export interface ManualApplicantDto {
  fullName?: string;
  phone?: string | null;
  email?: string | null;
  cvUrl?: string | null;
  homeLc?: string | null;
  opportunityTitle?: string | null;
  product?: string;
  memberId?: string | null;
}

type Scope = Pick<
  ApplicationListQuery,
  'statuses' | 'excludeStatuses' | 'assignedMemberId' | 'manual' | 'linked' | 'hideLinkedManual' | 'withoutLinkedManual' | 'byName'
>;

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
  | Manual      | view   | dept | dept | any | any   | —  |   (add · edit · delete)
  | link        | own    | dept | dept | any | any   | —  |   (own: the manual one is theirs)

  Manual applicants (the offline process) live in the same table, flagged
  `manual`, so assignment, tracking and comments work on them unchanged.
  Linking one to the EXPA application it later becomes copies its member and
  tracking onto it (replacing, by decision), keeps what it replaced for
  Unlink, and hides the manual one — nothing is deleted. One-to-one: linking
  another manual applicant to the same EXPA one first unlinks the previous.
*/
export class ApplicationUseCase {
  constructor(
    private readonly repo: IApplicationRepository,
    private readonly auth: IAuthRepository,
  ) {}

  async listApplicants(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'applicants');
    // Once approved, an EP moves to the Approved page: listed once, not twice.
    return this.page(departmentId, o, { manual: false, excludeStatuses: APPROVED_STATUSES });
  }

  /*
    My Applicants: the applicants assigned to the caller, until approval —
    from then on they are on the Approved page.
  */
  async listMine(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'mine');
    return this.page(departmentId, o, {
      excludeStatuses: APPROVED_STATUSES,
      assignedMemberId: caller.id,
      hideLinkedManual: true,
    });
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
    // My Applicants uses the applicants' choices, so members may read them.
    const departmentId = await this.department(caller, code, page === 'approved' ? 'approved' : 'mine');
    return page === 'approved'
      ? this.repo.filterOptions({ departmentId, statuses: APPROVED_STATUSES })
      : this.repo.filterOptions({ departmentId, excludeStatuses: APPROVED_STATUSES });
  }

  async listApproved(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'approved');
    if (o.status && !(APPROVED_STATUSES as readonly string[]).includes(o.status)) {
      return { data: [], total: 0, page: 1, pageSize: o.pageSize ?? 50 };
    }
    return this.page(departmentId, o, { manual: false, statuses: APPROVED_STATUSES });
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
    const app = await this.loadVisible(caller, id);
    // An EXPA applicant carries the comments made while they were offline.
    return this.repo.listComments(app.linkedManual ? [id, app.linkedManual.id] : [id]);
  }

  async addComment(caller: ApplicationCaller, id: string, body: string): Promise<ApplicationComment> {
    const app = await this.loadVisible(caller, id);
    // Approved EPs are read-only for members: they read the thread, no more.
    if (caller.role === UserRole.MEMBER && (APPROVED_STATUSES as readonly string[]).includes(app.status)) {
      throw new AppError('Approved EPs are read-only for members', 403);
    }
    const text = body.trim();
    if (!text) throw new AppError('Write something first', 400);
    return this.repo.addComment(id, caller.id, text);
  }

  // ─── Manual applicants (offline process) ─────────────────────────────────

  /** The department's manual applicants: waiting (default) or already linked. */
  async listManual(
    caller: ApplicationCaller,
    code: string,
    o: ApplicationListOptions & { linked?: boolean },
  ): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'applicants');
    return this.page(departmentId, o, { manual: true, linked: o.linked ?? false });
  }

  async createManual(caller: ApplicationCaller, code: string, dto: ManualApplicantDto): Promise<ApplicationRecord> {
    const departmentId = await this.department(caller, code, 'applicants');
    const upper = code.toUpperCase() as DepartmentCode;
    await this.assertManages(caller, upper);

    const fullName = dto.fullName?.trim() ?? '';
    if (fullName.length < 2) throw new AppError('Enter the full name', 400);
    const c = this.cleanContact(dto);
    const input: ManualApplicantInput = {
      departmentId,
      addedById: caller.id,
      product: this.manualProduct(upper, dto.product),
      fullName,
      phone: c.phone ?? null,
      email: c.email ?? null,
      cvUrl: c.cvUrl ?? null,
      homeLc: c.homeLc ?? null,
      opportunityTitle: c.opportunityTitle ?? null,
      assignedMemberId: dto.memberId ? await this.assertMember(dto.memberId, departmentId, upper) : null,
    };
    return this.repo.createManual(`man_${randomUUID()}`, input);
  }

  async updateManual(caller: ApplicationCaller, id: string, dto: ManualApplicantDto): Promise<ApplicationRecord> {
    const app = await this.loadManual(caller, id);
    await this.assertManages(caller, app.departmentCode);
    const departmentId = (await this.auth.findDepartmentIdByCode(app.departmentCode))!;

    const changes: Partial<Omit<ManualApplicantInput, 'departmentId' | 'addedById'>> = {};
    if (dto.fullName !== undefined) {
      const name = dto.fullName.trim();
      if (name.length < 2) throw new AppError('Enter the full name', 400);
      changes.fullName = name;
    }
    if (dto.product !== undefined) changes.product = this.manualProduct(app.departmentCode, dto.product);
    Object.assign(changes, this.cleanContact(dto, true));
    if (dto.memberId !== undefined) {
      changes.assignedMemberId = dto.memberId ? await this.assertMember(dto.memberId, departmentId, app.departmentCode) : null;
    }
    return this.repo.updateManual(id, changes);
  }

  /*
    Deleting is the last resort the offline process asked for: only a manual
    applicant, only while not linked (Unlink first, so nothing linked to an
    EXPA applicant disappears from under it).
  */
  async deleteManual(caller: ApplicationCaller, id: string): Promise<void> {
    const app = await this.loadManual(caller, id);
    await this.assertManages(caller, app.departmentCode);
    if (app.linkedTo) throw new AppError(`Linked to ${app.linkedTo.fullName} on EXPA. Unlink it first.`, 409);
    await this.repo.delete(id);
  }

  /*
    Step one of the Link dialog: the department's EXPA applicants (any
    status) that nobody has linked a manual applicant to yet, by name.
  */
  async listLinkable(caller: ApplicationCaller, code: string, o: ApplicationListOptions): Promise<ApplicationPage> {
    const departmentId = await this.department(caller, code, 'applicants');
    return this.page(departmentId, { ...o, pageSize: o.pageSize ?? 50 }, { manual: false, withoutLinkedManual: true, byName: true });
  }

  /*
    Step two: the manual applicants that could be linked, by name — the
    department's unlinked ones, or for a member only those they follow.
  */
  async linkCandidates(caller: ApplicationCaller, expaId: string): Promise<ApplicationRecord[]> {
    const expa = await this.loadExpa(caller, expaId);
    const departmentId = (await this.auth.findDepartmentIdByCode(expa.departmentCode))!;
    const manages = await this.manages(caller, expa.departmentCode);
    const { data } = await this.repo.list({
      departmentId,
      manual: true,
      linked: false,
      byName: true,
      ...(manages ? {} : { assignedMemberId: caller.id }),
      page: 1,
      pageSize: 500,
    });
    return data;
  }

  async link(caller: ApplicationCaller, expaId: string, manualId: string): Promise<ApplicationRecord> {
    const expa = await this.loadExpa(caller, expaId);
    const manual = await this.loadManual(caller, manualId);
    if (manual.departmentCode !== expa.departmentCode) {
      throw new AppError('A manual applicant links only within its own department', 400);
    }
    if (manual.linkedTo && manual.linkedTo.id !== expaId) {
      throw new AppError(`${manual.fullName} is already linked to ${manual.linkedTo.fullName}. Unlink it there first.`, 409);
    }
    await this.assertMayLink(caller, expa, manual);

    // One-to-one: the manual applicant linked here before goes back to its list.
    if (expa.linkedManual && expa.linkedManual.id !== manualId) {
      await this.repo.unlink(expaId, expa.linkedManual.id, await this.repo.preLinkState(expaId));
    }
    const current = (await this.repo.findById(expaId))!;
    if (current.linkedManual?.id === manualId) return current;

    const pre: PreLinkState = {
      assignedMemberId: current.assignedMember?.id ?? null,
      assignedAt: current.assignedAt?.toISOString() ?? null,
      tracking: current.tracking,
    };
    // Replace, by decision: the offline tracking becomes the EXPA applicant's.
    // The member carries over too, unless the manual one had none.
    return this.repo.link(expaId, manualId, pre, {
      assignedMemberId: manual.assignedMember?.id ?? current.assignedMember?.id ?? null,
      assignedAt: manual.assignedMember ? manual.assignedAt : current.assignedAt,
      tracking: manual.tracking,
    });
  }

  /** Undoes link(): the EXPA applicant gets back what it had, the manual one returns to its list. */
  async unlink(caller: ApplicationCaller, expaId: string): Promise<ApplicationRecord> {
    const expa = await this.loadExpa(caller, expaId);
    if (!expa.linkedManual) throw new AppError('This applicant is not linked to a manual applicant', 400);
    const manual = (await this.repo.findById(expa.linkedManual.id))!;
    await this.assertMayLink(caller, expa, manual);
    return this.repo.unlink(expaId, manual.id, await this.repo.preLinkState(expaId));
  }

  private manualProduct(code: DepartmentCode, product?: string): Product {
    if (code === DepartmentCode.IGV) return Product.GV;
    const p = product?.toUpperCase();
    if (p !== Product.GTA && p !== Product.GTE) throw new AppError('Choose the product: GTa or GTe', 400);
    return p as Product;
  }

  private cleanContact(dto: ManualApplicantDto, partial = false) {
    const out: Partial<Pick<ManualApplicantInput, 'phone' | 'email' | 'cvUrl' | 'homeLc' | 'opportunityTitle'>> = {};
    const text = (v: string | null | undefined, max: number, label: string) => {
      const t = v?.trim() ?? '';
      if (t.length > max) throw new AppError(`${label} is too long`, 400);
      return t || null;
    };
    if (!partial || dto.phone !== undefined) out.phone = text(dto.phone, 40, 'Phone');
    if (!partial || dto.email !== undefined) {
      const e = text(dto.email, 200, 'Email');
      if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new AppError('Not a valid email', 400);
      out.email = e;
    }
    if (!partial || dto.cvUrl !== undefined) {
      const u = text(dto.cvUrl, 1000, 'CV link');
      if (u && !/^https?:\/\//i.test(u)) throw new AppError('The CV link must start with http:// or https://', 400);
      out.cvUrl = u;
    }
    if (!partial || dto.homeLc !== undefined) out.homeLc = text(dto.homeLc, 120, 'IR group');
    if (!partial || dto.opportunityTitle !== undefined) out.opportunityTitle = text(dto.opportunityTitle, 300, 'Opportunity');
    return out;
  }

  // Same rule as assigning on Applicants.
  private async assertMember(memberId: string, departmentId: string, code: DepartmentCode): Promise<string> {
    const m = await this.auth.findById(memberId);
    const ok =
      !!m &&
      !m.isDisabled &&
      m.status === AccountStatus.ACTIVE &&
      m.departmentId === departmentId &&
      [UserRole.MEMBER, UserRole.TEAM_LEADER, UserRole.VP].includes(m.role);
    if (!ok) throw new AppError(`Choose an active member of ${code}`, 400);
    return memberId;
  }

  private async manages(caller: ApplicationCaller, code: DepartmentCode): Promise<boolean> {
    if (canSwitchDepartment(caller.role)) return true;
    if (caller.role !== UserRole.TEAM_LEADER && caller.role !== UserRole.VP) return false;
    const own = caller.departmentId ? await this.auth.findDepartmentCode(caller.departmentId) : null;
    return own === code;
  }

  private async assertManages(caller: ApplicationCaller, code: DepartmentCode): Promise<void> {
    if (!(await this.manages(caller, code))) {
      throw new AppError('Only team leaders, VPs, the LCP and the Admin manage manual applicants', 403);
    }
  }

  // Linking: whoever manages the department, or the member the manual applicant is theirs.
  private async assertMayLink(caller: ApplicationCaller, expa: ApplicationRecord, manual: ApplicationRecord): Promise<void> {
    if (await this.manages(caller, expa.departmentCode)) return;
    if (manual.assignedMember?.id === caller.id) return;
    throw new AppError('Only the member following this manual applicant, their TL or VP can link it', 403);
  }

  private async loadManual(caller: ApplicationCaller, id: string): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app || !app.manual) throw new AppError('Manual applicant not found', 404);
    await this.department(caller, app.departmentCode, 'applicants');
    return app;
  }

  private async loadExpa(caller: ApplicationCaller, id: string): Promise<ApplicationRecord> {
    const app = await this.loadVisible(caller, id);
    if (app.manual) throw new AppError('Link from the EXPA applicant, not the manual one', 400);
    return app;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async page(departmentId: string, o: ApplicationListOptions, scope: Scope): Promise<ApplicationPage> {
    const page = Math.max(1, o.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, o.pageSize ?? 50));
    const { data, total } = await this.repo.list({
      departmentId,
      ...scope,
      status: o.status?.toLowerCase(),
      product: o.product?.toUpperCase(),
      country: o.country,
      lc: o.lc,
      project: o.project,
      approvedFrom: this.day(o.approvedFrom, 'start'),
      approvedTo: this.day(o.approvedTo, 'end'),
      appliedFrom: this.day(o.appliedFrom, 'start'),
      appliedTo: this.day(o.appliedTo, 'end'),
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

  /*
    Which department's page the caller may open. 'mine' is My Applicants
    (and its filter choices): anyone in the department. Applicants and
    Manual Applicants are for TLs and VPs; members only have My Applicants,
    plus Approved EPs read-only.
  */
  private async department(caller: ApplicationCaller, code: string, page: 'applicants' | 'approved' | 'mine'): Promise<string> {
    const upper = code.toUpperCase() as DepartmentCode;
    if (!CRM_DEPARTMENTS.includes(upper)) throw new AppError('Only IGV and IGT have applicants', 404);

    if (!canSwitchDepartment(caller.role)) {
      const own = caller.departmentId ? await this.auth.findDepartmentCode(caller.departmentId) : null;
      // Members see Approved too, read-only: assigning stays with TLs and VPs.
      if (own !== upper) throw new AppError(`You can't view ${upper}'s ${page === 'mine' ? 'applicants' : page}`, 403);
      if (page === 'applicants' && caller.role === UserRole.MEMBER) {
        throw new AppError('Applicants are for team leaders and VPs; yours are in My Applicants', 403);
      }
    }
    const id = await this.auth.findDepartmentIdByCode(upper);
    if (!id) throw new AppError('That department does not exist', 404);
    return id;
  }

  /*
    An application the caller may see where it is listed: Approved for an
    approved-or-beyond one, Applicants for the rest.
  */
  private async loadVisible(caller: ApplicationCaller, id: string): Promise<ApplicationRecord> {
    const app = await this.repo.findById(id);
    if (!app) throw new AppError('Application not found', 404);
    const approved = (APPROVED_STATUSES as readonly string[]).includes(app.status);
    // A member opens only their own applicants (My Applicants), and approved EPs.
    if (!approved && caller.role === UserRole.MEMBER) {
      await this.department(caller, app.departmentCode, 'mine');
      if (app.assignedMember?.id !== caller.id) throw new AppError('You can only open the applicants assigned to you', 403);
      return app;
    }
    await this.department(caller, app.departmentCode, approved ? 'approved' : 'applicants');
    return app;
  }
}
