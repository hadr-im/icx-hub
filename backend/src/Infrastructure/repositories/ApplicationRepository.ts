import { Prisma, PrismaClient } from '@prisma/client';
import {
  ApplicationFilterOptions,
  ApplicationListQuery,
  IApplicationRepository,
} from '../../Domain/abstracts/IApplicationRepository';
import { DepartmentCode, Product } from '../../Domain/enums/Department';
import {
  ApplicationComment,
  ApplicationRecord,
  ApplicationTracking,
  ExpaApplication,
  ManualApplicantInput,
  OFFLINE_STATUS,
  PreLinkState,
} from '../../Domain/types/Application';
import { prisma } from '../Database/PrismaService';

const INCLUDE = {
  department: { select: { code: true } },
  assignedMember: { select: { id: true, fullName: true } },
  linkedTo: { select: { id: true, fullName: true } },
  linkedManual: { select: { id: true, fullName: true, _count: { select: { comments: true } } } },
  _count: { select: { comments: true } },
} satisfies Prisma.ApplicationInclude;

const trackingOf = (t: ApplicationTracking) => ({
  contacted: t.contacted,
  processGroup: t.processGroup,
  moralInterview: t.moralInterview,
  technicalInterview: t.technicalInterview,
  task: t.task,
  introVideo: t.introVideo,
  notes: t.notes,
});

type Row = Prisma.ApplicationGetPayload<{ include: typeof INCLUDE }>;

// EXPA's own fields: what a sync may overwrite. Ours (member, notified) are left alone.
function expaFields(a: ExpaApplication & { departmentId: string }) {
  return {
    departmentId: a.departmentId,
    product: a.product,
    personId: a.personId,
    fullName: a.fullName,
    email: a.email,
    phone: a.phone,
    cvUrl: a.cvUrl,
    homeLc: a.homeLc,
    homeMc: a.homeMc,
    homeMcCountry: a.homeMcCountry,
    opportunityId: a.opportunityId,
    opportunityTitle: a.opportunityTitle,
    organisation: a.organisation,
    project: a.project,
    backgrounds: a.backgrounds,
    status: a.status,
    appliedAt: a.appliedAt,
    dateApproved: a.dateApproved,
    dateRealized: a.dateRealized,
    experienceStartDate: a.experienceStartDate,
    experienceEndDate: a.experienceEndDate,
    expaUpdatedAt: a.expaUpdatedAt,
  };
}

export class ApplicationRepository implements IApplicationRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  // EXPA applications only: manual ones say nothing about whether EXPA was imported.
  count(): Promise<number> {
    return this.db.application.count({ where: { manual: false } });
  }

  async newestExpaUpdate(): Promise<Date | null> {
    const r = await this.db.application.aggregate({ _max: { expaUpdatedAt: true } });
    return r._max.expaUpdatedAt;
  }

  async existingIds(ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const rows = await this.db.application.findMany({ where: { id: { in: ids } }, select: { id: true } });
    return new Set(rows.map((r) => r.id));
  }

  async upsertMany(apps: (ExpaApplication & { departmentId: string })[]): Promise<void> {
    const existing = await this.existingIds(apps.map((a) => a.id));
    const fresh = apps.filter((a) => !existing.has(a.id));
    if (fresh.length) {
      await this.db.application.createMany({
        data: fresh.map((a) => ({ id: a.id, ...expaFields(a) })),
        skipDuplicates: true,
      });
    }
    // Known ones, in small batches: each is its own UPDATE.
    const known = apps.filter((a) => existing.has(a.id));
    for (let i = 0; i < known.length; i += 50) {
      await this.db.$transaction(
        known.slice(i, i + 50).map((a) => this.db.application.update({ where: { id: a.id }, data: expaFields(a) })),
      );
    }
  }

  async markNotified(ids: string[]): Promise<void> {
    if (ids.length) await this.db.application.updateMany({ where: { id: { in: ids } }, data: { notifiedAt: new Date() } });
  }

  async list(q: ApplicationListQuery): Promise<{ data: ApplicationRecord[]; total: number }> {
    const where: Prisma.ApplicationWhereInput = {
      departmentId: q.departmentId,
      ...(q.statuses ? { status: { in: [...q.statuses] } } : {}),
      ...(q.excludeStatuses ? { NOT: { status: { in: [...q.excludeStatuses] } } } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.product ? { product: q.product as Product } : {}),
      ...(q.assignedMemberId ? { assignedMemberId: q.assignedMemberId } : {}),
      ...(q.manual !== undefined ? { manual: q.manual } : {}),
      ...(q.linked !== undefined ? { linkedToId: q.linked ? { not: null } : null } : {}),
      ...(q.withoutLinkedManual ? { linkedManual: { is: null } } : {}),
      ...(q.country ? { homeMc: q.country } : {}),
      ...(q.lc ? { homeLc: q.lc } : {}),
      ...(q.project ? { project: q.project } : {}),
      ...(q.appliedFrom || q.appliedTo
        ? {
            appliedAt: {
              ...(q.appliedFrom ? { gte: q.appliedFrom } : {}),
              ...(q.appliedTo ? { lte: q.appliedTo } : {}),
            },
          }
        : {}),
      ...(q.approvedFrom || q.approvedTo
        ? {
            dateApproved: {
              ...(q.approvedFrom ? { gte: q.approvedFrom } : {}),
              ...(q.approvedTo ? { lte: q.approvedTo } : {}),
            },
          }
        : {}),
    };
    const and: Prisma.ApplicationWhereInput[] = [];
    // A linked manual applicant lives on as its EXPA application.
    if (q.hideLinkedManual) and.push({ OR: [{ manual: false }, { linkedToId: null }] });
    if (q.search) {
      and.push({ OR: [
        { fullName: { contains: q.search, mode: 'insensitive' } },
        { email: { contains: q.search, mode: 'insensitive' } },
        { personId: q.search },
        { id: q.search },
        { opportunityId: q.search },
        { organisation: { contains: q.search, mode: 'insensitive' } },
        { phone: { contains: q.search } },
      ] });
    }
    if (and.length) where.AND = and;
    // Approved page: newest approval first; Applicants: newest application first.
    const orderBy: Prisma.ApplicationOrderByWithRelationInput[] = q.byName
      ? [{ fullName: 'asc' }]
      : q.statuses
      ? [{ dateApproved: { sort: 'desc', nulls: 'last' } }, { appliedAt: 'desc' }]
      : [{ appliedAt: 'desc' }];

    const [rows, total] = await this.db.$transaction([
      this.db.application.findMany({
        where,
        include: INCLUDE,
        orderBy,
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.db.application.count({ where }),
    ]);
    return { data: rows.map((r) => this.toRecord(r)), total };
  }

  async filterOptions(
    scope: Pick<ApplicationListQuery, 'departmentId' | 'statuses' | 'excludeStatuses'>,
  ): Promise<ApplicationFilterOptions> {
    const where: Prisma.ApplicationWhereInput = {
      departmentId: scope.departmentId,
      manual: false,
      ...(scope.statuses ? { status: { in: [...scope.statuses] } } : {}),
      ...(scope.excludeStatuses ? { NOT: { status: { in: [...scope.excludeStatuses] } } } : {}),
    };
    const [mcs, lcs, projects] = await Promise.all([
      this.db.application.groupBy({
        by: ['homeMc', 'homeMcCountry'],
        where: { ...where, homeMc: { not: null } },
        _count: { _all: true },
      }),
      this.db.application.groupBy({
        by: ['homeLc', 'homeMc'],
        where: { ...where, homeLc: { not: null } },
        _count: { _all: true },
      }),
      this.db.application.groupBy({
        by: ['project'],
        where: { ...where, project: { not: null } },
        _count: { _all: true },
      }),
    ]);
    const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
    return {
      countries: mcs.map((m) => ({ name: m.homeMc!, country: m.homeMcCountry, count: m._count._all })).sort(byName),
      lcs: lcs.map((l) => ({ name: l.homeLc!, mc: l.homeMc, count: l._count._all })).sort(byName),
      projects: projects.map((p) => ({ name: p.project!, count: p._count._all })).sort(byName),
    };
  }

  async findById(id: string): Promise<ApplicationRecord | null> {
    const row = await this.db.application.findUnique({ where: { id }, include: INCLUDE });
    return row ? this.toRecord(row) : null;
  }

  async assignMember(id: string, memberId: string | null): Promise<ApplicationRecord> {
    const row = await this.db.application.update({
      where: { id },
      data: { assignedMemberId: memberId, assignedAt: memberId ? new Date() : null },
      include: INCLUDE,
    });
    return this.toRecord(row);
  }

  async updateTracking(id: string, changes: Partial<ApplicationTracking>): Promise<ApplicationRecord> {
    const row = await this.db.application.update({ where: { id }, data: changes, include: INCLUDE });
    return this.toRecord(row);
  }

  async listComments(applicationIds: string[]): Promise<ApplicationComment[]> {
    const rows = await this.db.applicationComment.findMany({
      where: { applicationId: { in: applicationIds } },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
    return rows.map((r) => ({ id: r.id, applicationId: r.applicationId, author: r.author, body: r.body, createdAt: r.createdAt }));
  }

  async createManual(id: string, input: ManualApplicantInput): Promise<ApplicationRecord> {
    const row = await this.db.application.create({
      data: {
        id,
        manual: true,
        status: OFFLINE_STATUS,
        appliedAt: new Date(),
        departmentId: input.departmentId,
        product: input.product,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        cvUrl: input.cvUrl,
        homeLc: input.homeLc,
        opportunityTitle: input.opportunityTitle,
        addedById: input.addedById,
        assignedMemberId: input.assignedMemberId,
        assignedAt: input.assignedMemberId ? new Date() : null,
      },
      include: INCLUDE,
    });
    return this.toRecord(row);
  }

  async updateManual(
    id: string,
    changes: Partial<Omit<ManualApplicantInput, 'departmentId' | 'addedById'>>,
  ): Promise<ApplicationRecord> {
    const { assignedMemberId, ...fields } = changes;
    const row = await this.db.application.update({
      where: { id },
      data: {
        ...fields,
        ...(assignedMemberId !== undefined
          ? { assignedMemberId, assignedAt: assignedMemberId ? new Date() : null }
          : {}),
      },
      include: INCLUDE,
    });
    return this.toRecord(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.application.delete({ where: { id } }); // comments cascade
  }

  async preLinkState(expaId: string): Promise<PreLinkState | null> {
    const row = await this.db.application.findUnique({ where: { id: expaId }, select: { preLinkState: true } });
    return (row?.preLinkState as PreLinkState | null) ?? null;
  }

  async link(
    expaId: string,
    manualId: string,
    pre: PreLinkState,
    apply: { assignedMemberId: string | null; assignedAt: Date | null; tracking: ApplicationTracking },
  ): Promise<ApplicationRecord> {
    const [, row] = await this.db.$transaction([
      this.db.application.update({ where: { id: manualId }, data: { linkedToId: expaId } }),
      this.db.application.update({
        where: { id: expaId },
        data: {
          preLinkState: pre as unknown as Prisma.InputJsonValue,
          assignedMemberId: apply.assignedMemberId,
          assignedAt: apply.assignedAt,
          ...trackingOf(apply.tracking),
        },
        include: INCLUDE,
      }),
    ]);
    return this.toRecord(row);
  }

  async unlink(expaId: string, manualId: string, restore: PreLinkState | null): Promise<ApplicationRecord> {
    const [, row] = await this.db.$transaction([
      this.db.application.update({ where: { id: manualId }, data: { linkedToId: null } }),
      this.db.application.update({
        where: { id: expaId },
        data: {
          preLinkState: Prisma.DbNull,
          ...(restore
            ? {
                assignedMemberId: restore.assignedMemberId,
                assignedAt: restore.assignedAt ? new Date(restore.assignedAt) : null,
                ...trackingOf(restore.tracking),
              }
            : {}),
        },
        include: INCLUDE,
      }),
    ]);
    return this.toRecord(row);
  }

  async addComment(applicationId: string, authorId: string, body: string): Promise<ApplicationComment> {
    const r = await this.db.applicationComment.create({
      data: { applicationId, authorId, body },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
    return { id: r.id, applicationId: r.applicationId, author: r.author, body: r.body, createdAt: r.createdAt };
  }

  private toRecord(r: Row): ApplicationRecord {
    return {
      id: r.id,
      departmentCode: r.department.code as DepartmentCode,
      product: r.product as Product,
      personId: r.personId,
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      cvUrl: r.cvUrl,
      homeLc: r.homeLc,
      homeMc: r.homeMc,
      homeMcCountry: r.homeMcCountry,
      opportunityId: r.opportunityId,
      opportunityTitle: r.opportunityTitle,
      organisation: r.organisation,
      project: r.project,
      backgrounds: r.backgrounds,
      status: r.status,
      appliedAt: r.appliedAt,
      dateApproved: r.dateApproved,
      dateRealized: r.dateRealized,
      experienceStartDate: r.experienceStartDate,
      experienceEndDate: r.experienceEndDate,
      assignedMember: r.assignedMember,
      assignedAt: r.assignedAt,
      tracking: {
        contacted: r.contacted,
        processGroup: r.processGroup,
        moralInterview: r.moralInterview,
        technicalInterview: r.technicalInterview,
        task: r.task,
        introVideo: r.introVideo,
        notes: r.notes,
      },
      commentCount: r._count.comments + (r.linkedManual?._count.comments ?? 0),
      manual: r.manual,
      linkedTo: r.linkedTo,
      linkedManual: r.linkedManual ? { id: r.linkedManual.id, fullName: r.linkedManual.fullName } : null,
    };
  }
}
