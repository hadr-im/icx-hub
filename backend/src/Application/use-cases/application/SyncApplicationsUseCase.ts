import { IApplicationRepository } from '../../../Domain/abstracts/IApplicationRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { IExpaClient } from '../../../Domain/abstracts/IExpaClient';
import { DepartmentCode, Product } from '../../../Domain/enums/Department';
import { UserRole } from '../../../Domain/enums/UserRole';
import { ExpaApplication, PRODUCT_LABEL } from '../../../Domain/types/Application';
import { IMailService } from '../../abstracts/IMailService';

/*
  The applications sync (spec §11), run every 30 minutes by the scheduler.

  Watermark: only applications EXPA has touched since the newest update we
  hold, less an overlap — a status change on an old application is a touch,
  so approvals and realisations come through as well as new applicants. The
  overlap covers clocks that disagree and EXPA indexing late; it costs a few
  re-read rows. `full` ignores the watermark and re-reads the season.

  New applicants email the TLs and the VP of the department that runs the
  product. Never on the first import: a fresh database would otherwise mail
  every applicant of the season at once.
*/

const OVERLAP_HOURS = Number(process.env['APPLICATIONS_SYNC_OVERLAP_HOURS'] ?? 6);

const DEPARTMENT_OF: Record<Product, DepartmentCode> = {
  [Product.GV]: DepartmentCode.IGV,
  [Product.GTA]: DepartmentCode.IGT,
  [Product.GTE]: DepartmentCode.IGT,
};

export interface SyncApplicationsResult {
  since: string | null;
  fetched: number;
  inserted: number;
  updated: number;
  emailed: number;
  emailSkipped?: string;
}

export class SyncApplicationsUseCase {
  constructor(
    private readonly expa: IExpaClient,
    private readonly repo: IApplicationRepository,
    private readonly auth: IAuthRepository,
    private readonly mail: IMailService,
  ) {}

  async execute(full = false): Promise<SyncApplicationsResult> {
    const firstImport = (await this.repo.count()) === 0;
    const since = full || firstImport ? null : await this.watermark();

    const apps = await this.expa.fetchApplications(since);
    const departmentIds = await this.departmentIds();
    const existing = await this.repo.existingIds(apps.map((a) => a.id));

    await this.repo.upsertMany(apps.map((a) => ({ ...a, departmentId: departmentIds[DEPARTMENT_OF[a.product]] })));

    const fresh = apps.filter((a) => !existing.has(a.id));
    const result: SyncApplicationsResult = {
      since: since?.toISOString() ?? null,
      fetched: apps.length,
      inserted: fresh.length,
      updated: apps.length - fresh.length,
      emailed: 0,
    };

    if (firstImport) {
      if (fresh.length) result.emailSkipped = 'first import: no emails sent';
      return result;
    }
    if (!fresh.length) return result;
    if (!this.mail.isConfigured()) {
      result.emailSkipped = 'SMTP is not configured';
      return result;
    }

    result.emailed = await this.notify(fresh, departmentIds);
    return result;
  }

  private async watermark(): Promise<Date | null> {
    const newest = await this.repo.newestExpaUpdate();
    return newest ? new Date(newest.getTime() - OVERLAP_HOURS * 3600_000) : null;
  }

  private async departmentIds(): Promise<Record<DepartmentCode, string>> {
    const out = {} as Record<DepartmentCode, string>;
    for (const code of [DepartmentCode.IGV, DepartmentCode.IGT]) {
      const id = await this.auth.findDepartmentIdByCode(code);
      if (!id) throw new Error(`Department ${code} is missing`);
      out[code] = id;
    }
    return out;
  }

  /*
    One email per new applicant, to the active TLs and VP of its department.
    A failed send is logged and the rest go on; only sent ones are marked.
  */
  private async notify(fresh: ExpaApplication[], departmentIds: Record<DepartmentCode, string>): Promise<number> {
    const recipients: Partial<Record<DepartmentCode, string[]>> = {};
    for (const code of [DepartmentCode.IGV, DepartmentCode.IGT]) {
      const people = await this.auth.findActiveDepartmentMembers(departmentIds[code]);
      recipients[code] = people
        .filter((p) => p.role === UserRole.TEAM_LEADER || p.role === UserRole.VP)
        .map((p) => p.email);
    }

    let nationalities = new Map<string, string>();
    try {
      nationalities = await this.expa.fetchNationalities();
    } catch (err) {
      console.error('[SyncApplications] Nationalities unavailable:', err);
    }

    const sent: string[] = [];
    for (const a of fresh) {
      const to = recipients[DEPARTMENT_OF[a.product]] ?? [];
      if (!to.length) continue;
      try {
        await this.mail.sendNewApplicant(to, {
          fullName: a.fullName,
          personId: a.personId,
          phone: a.phone ?? 'Not Provided',
          nationality: a.nationalityIds.map((id) => nationalities.get(id) ?? id).join(', ') || '—',
          homeMc: a.homeMc ?? '—',
          homeLc: a.homeLc ?? '—',
          product: PRODUCT_LABEL[a.product],
          opportunityId: a.opportunityId,
          opportunityTitle: a.opportunityTitle ?? '—',
          organisation: a.organisation ?? '—',
        });
        sent.push(a.id);
      } catch (err) {
        console.error(`[SyncApplications] Email for ${a.id} failed:`, err);
      }
    }
    await this.repo.markNotified(sent);
    return sent.length;
  }
}
