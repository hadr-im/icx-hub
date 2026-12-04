import { IDashboardRepository } from '../../../Domain/abstracts/IDashboardRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { CRM_DEPARTMENTS, DepartmentCode, SALES_DEPARTMENTS } from '../../../Domain/enums/Department';
import { canSwitchDepartment, UserRole } from '../../../Domain/enums/UserRole';
import {
  computeLeaderboard,
  computeLeadStats,
  computeExpaStats,
  computeValidationStats,
  DateWindow,
  ExpaStats,
  LeadStats,
  MemberStats,
  ValidationStats,
} from '../../../Domain/services/DashboardMath';
import { AppError } from '../../errors/AppError';
import { LeadAccessPolicy, LeadViewer } from '../lead/LeadAccessPolicy';

export interface DashboardCaller {
  id: string;
  role: UserRole;
  departmentId: string | null;
}

export interface PeriodQuery {
  from?: string; // YYYY-MM-DD
  to?: string;
}

export interface DepartmentDashboard extends LeadStats {
  leaderboard: MemberStats[];
  // EXPA figures for the whole department; null for one member's view,
  // since applications are not tied to members (spec §11).
  expa: ExpaStats | null;
}

export interface BdDashboard {
  validation: ValidationStats;
  stats: LeadStats;
}

/*
  The four dashboards (spec §10). Who may see which is the same as who may
  see the leads underneath: My for anyone with a CRM, Team/Global for
  whoever can open that department's CRM, BD for BD, the LCP and the Admin.
*/
export class DashboardUseCase {
  constructor(
    private readonly repo: IDashboardRepository,
    private readonly auth: IAuthRepository,
  ) {}

  async mine(caller: DashboardCaller, q: PeriodQuery): Promise<LeadStats> {
    const viewer = await this.viewer(caller);
    if (!LeadAccessPolicy.canCreate(viewer) || !caller.departmentId) {
      throw new AppError('Only members, team leaders and VPs of IGV, IGT and BD keep a CRM', 403);
    }
    const rows = await this.repo.findLeadRows({ departmentIds: [caller.departmentId], ownerId: caller.id });
    return computeLeadStats(rows, this.window(q));
  }

  /** The whole department, or one member of it with `ownerId`. */
  async department(
    caller: DashboardCaller,
    code: string,
    q: PeriodQuery & { ownerId?: string },
  ): Promise<DepartmentDashboard> {
    const viewer = await this.viewer(caller);
    const upper = code.toUpperCase() as DepartmentCode;
    // BD too (its people's sales figures), for the LCP and Admin: the policy decides.
    if (!SALES_DEPARTMENTS.includes(upper)) throw new AppError('Only IGV, IGT and BD keep a CRM', 404);
    if (!LeadAccessPolicy.canViewDepartment(viewer, upper)) {
      throw new AppError(`You can't view the ${upper} dashboards`, 403);
    }
    const departmentId = await this.departmentId(upper);
    const w = this.window(q);
    const [rows, apps] = await Promise.all([
      this.repo.findLeadRows({ departmentIds: [departmentId], ownerId: q.ownerId }),
      // EXPA figures: IGV and IGT only, and only for the whole department.
      q.ownerId || upper === DepartmentCode.BD ? Promise.resolve(null) : this.repo.findApplicationRows([departmentId]),
    ]);
    return {
      ...computeLeadStats(rows, w),
      leaderboard: q.ownerId ? [] : computeLeaderboard(rows, w),
      expa: apps ? computeExpaStats(apps, w) : null,
    };
  }

  async bd(caller: DashboardCaller, q: PeriodQuery & { department?: string }): Promise<BdDashboard> {
    const viewer = await this.viewer(caller);
    const isBd = viewer.departmentCode === DepartmentCode.BD && !canSwitchDepartment(viewer.role);
    if (!isBd && !canSwitchDepartment(viewer.role)) {
      throw new AppError('The BD dashboard is for Business Development, the LCP and the Admin', 403);
    }

    const wanted = q.department?.toUpperCase() as DepartmentCode | undefined;
    const codes = wanted && CRM_DEPARTMENTS.includes(wanted) ? [wanted] : CRM_DEPARTMENTS;
    const departmentIds = await Promise.all(codes.map((c) => this.departmentId(c)));
    const rows = await this.repo.findLeadRows({ departmentIds });
    const w = this.window(q);
    return { validation: computeValidationStats(rows, w), stats: computeLeadStats(rows, w) };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  /*
    Two calendar days, both inclusive, as the period filter sends them. Read
    as UTC days — the same days meeting dates are stored on.
  */
  private window(q: PeriodQuery): DateWindow | undefined {
    if (!q.from && !q.to) return undefined;
    const day = /^\d{4}-\d{2}-\d{2}$/;
    if ((q.from && !day.test(q.from)) || (q.to && !day.test(q.to))) {
      throw new AppError('Dates must look like 2026-11-26', 400);
    }
    return {
      from: q.from ? new Date(`${q.from}T00:00:00.000Z`) : new Date(0),
      to: q.to ? new Date(`${q.to}T23:59:59.999Z`) : new Date(8.64e15),
    };
  }

  private async viewer(caller: DashboardCaller): Promise<LeadViewer> {
    const departmentCode = caller.departmentId ? await this.auth.findDepartmentCode(caller.departmentId) : null;
    return { id: caller.id, role: caller.role, departmentCode };
  }

  private async departmentId(code: DepartmentCode): Promise<string> {
    const id = await this.auth.findDepartmentIdByCode(code);
    if (!id) throw new AppError('That department does not exist', 404);
    return id;
  }
}
