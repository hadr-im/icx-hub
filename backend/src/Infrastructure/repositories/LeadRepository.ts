import { Prisma, PrismaClient } from '@prisma/client';

import {
  ContactInput,
  ILeadRepository,
  LeadChanges,
  LeadListQuery,
  LeadOwnerSummary,
  LeadPage,
  NewLead,
} from '../../Domain/abstracts/ILeadRepository';
import { DepartmentCode, Product } from '../../Domain/enums/Department';
import { ClosingStatus, ContactKind, ImportantNote, LeadField, LeadStatus } from '../../Domain/enums/Lead';
import { ContactConflict, LeadComment, LeadRecord, SimilarLead } from '../../Domain/types/Lead';
import { UserRole } from '../../Domain/enums/UserRole';
import { REACHED_STATUSES } from '../../Domain/services/DashboardMath';
import { prisma } from '../Database/PrismaService';

// Everything a LeadRecord needs, in one query.
const LEAD_INCLUDE = {
  department: { select: { code: true } },
  owner: { select: { id: true, fullName: true, isDisabled: true, role: true } },
  validatedBy: { select: { id: true, fullName: true } },
  contacts: { orderBy: [{ kind: 'asc' }, { position: 'asc' }] },
  _count: { select: { comments: true } },
} satisfies Prisma.LeadInclude;

type LeadRow = Prisma.LeadGetPayload<{ include: typeof LEAD_INCLUDE }>;

// How close two names must be for the warning (pg_trgm similarity, 0–1).
const SIMILARITY_THRESHOLD = 0.45;
const SIMILAR_LIMIT = 5;

export class LeadRepository implements ILeadRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  async create(lead: NewLead): Promise<LeadRecord> {
    const row = await this.db.lead.create({
      data: {
        departmentId: lead.departmentId,
        ownerId: lead.ownerId,
        customerName: lead.customerName,
        nameKey: lead.nameKey,
        field: lead.field,
        product: lead.product,
        address: lead.address,
        contacts: { create: this.contactRows(lead.phones, lead.emails) },
      },
      include: LEAD_INCLUDE,
    });
    return this.toRecord(row);
  }

  async findById(id: string): Promise<LeadRecord | null> {
    const row = await this.db.lead.findUnique({ where: { id }, include: LEAD_INCLUDE });
    return row ? this.toRecord(row) : null;
  }

  async list(query: LeadListQuery): Promise<LeadPage> {
    const where: Prisma.LeadWhereInput = {
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.field ? { field: query.field } : {}),
      ...(query.validated !== undefined ? { validated: query.validated } : {}),
      // "Waiting" never includes a VP's leads: they skip validation.
      ...(query.validated === false ? { NOT: { owner: { role: 'VP' } } } : {}),
      ...(query.ownerLeft ? { owner: { isDisabled: true } } : {}),
      ...(query.address ? { address: { equals: query.address, mode: 'insensitive' as const } } : {}),
    };

    if (query.search) {
      const digits = query.search.replace(/\D/g, '');
      where.OR = [
        { customerName: { contains: query.search, mode: 'insensitive' } },
        { contacts: { some: { normalized: { contains: query.search.toLowerCase() } } } },
        ...(digits.length >= 3 ? [{ contacts: { some: { normalized: { contains: digits } } } }] : []),
      ];
    }

    // Contacted: reached at some point, or a cold call/email/LinkedIn sent
    // (the dashboard funnel's rule).
    const contactedWhere: Prisma.LeadWhereInput = {
      AND: [
        where,
        {
          OR: [
            { status: { in: REACHED_STATUSES } },
            { coldCall: true },
            { coldEmail: true },
            { linkedin: true },
          ],
        },
      ],
    };

    const [rows, total, contacted] = await this.db.$transaction([
      this.db.lead.findMany({
        where,
        include: LEAD_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.lead.count({ where }),
      this.db.lead.count({ where: contactedWhere }),
    ]);
    return { data: rows.map((r) => this.toRecord(r)), total, contacted };
  }

  async update(id: string, changes: LeadChanges): Promise<LeadRecord> {
    const { phones, emails, ...columns } = changes;

    const row = await this.db.$transaction(async (tx) => {
      // Contacts of a kind are replaced as a set. Deleted first, inside the
      // same transaction, so re-saving a lead's own number never collides
      // with itself on the unique index.
      const kinds: ContactKind[] = [];
      if (phones) kinds.push(ContactKind.PHONE);
      if (emails) kinds.push(ContactKind.EMAIL);
      if (kinds.length) {
        await tx.leadContact.deleteMany({ where: { leadId: id, kind: { in: kinds } } });
        await tx.leadContact.createMany({
          data: this.contactRows(phones ?? [], emails ?? []).map((c) => ({ ...c, leadId: id })),
        });
      }

      return tx.lead.update({
        where: { id },
        data: { ...columns, meetingDates: columns.meetingDates ? { set: columns.meetingDates } : undefined },
        include: LEAD_INCLUDE,
      });
    });
    return this.toRecord(row);
  }

  async setValidation(id: string, validated: boolean, byUserId: string): Promise<LeadRecord> {
    const row = await this.db.lead.update({
      where: { id },
      data: validated
        ? { validated: true, validatedAt: new Date(), validatedById: byUserId }
        : { validated: false, validatedAt: null, validatedById: null },
      include: LEAD_INCLUDE,
    });
    return this.toRecord(row);
  }

  async findContactConflicts(
    phones: string[],
    emails: string[],
    excludeLeadId?: string,
  ): Promise<ContactConflict[]> {
    const or: Prisma.LeadContactWhereInput[] = [];
    if (phones.length) or.push({ kind: ContactKind.PHONE, normalized: { in: phones } });
    if (emails.length) or.push({ kind: ContactKind.EMAIL, normalized: { in: emails } });
    if (!or.length) return [];

    const rows = await this.db.leadContact.findMany({
      where: { OR: or, ...(excludeLeadId ? { leadId: { not: excludeLeadId } } : {}) },
      include: {
        lead: {
          select: {
            id: true,
            customerName: true,
            department: { select: { code: true } },
            owner: { select: { id: true, fullName: true, role: true } },
          },
        },
      },
    });

    return rows.map((r) => ({
      kind: r.kind as 'PHONE' | 'EMAIL',
      value: r.value,
      leadId: r.lead.id,
      customerName: r.lead.customerName,
      departmentCode: r.lead.department.code as DepartmentCode,
      ownerId: r.lead.owner.id,
      ownerName: r.lead.owner.fullName,
      ownerRole: r.lead.owner.role as UserRole,
    }));
  }

  /*
    Identical keys first, then the closest by trigram similarity, then one
    name containing the other ("Café Delice" vs "Café Delice Sahloul").
    Backed by the GIN trigram index on nameKey.
  */
  async findSimilarNames(key: string, excludeLeadId?: string): Promise<SimilarLead[]> {
    const exclude = excludeLeadId ?? '';
    const pattern = `%${key.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

    const rows = await this.db.$queryRaw<
      { id: string; customerName: string; code: string; ownerId: string; ownerName: string; ownerRole: string; identical: boolean }[]
    >`
      SELECT l."id", l."customerName", d."code", u."id" AS "ownerId", u."fullName" AS "ownerName", u."role"::text AS "ownerRole",
             (l."nameKey" = ${key}) AS "identical"
      FROM "Lead" l
      JOIN "Department" d ON d."id" = l."departmentId"
      JOIN "User" u ON u."id" = l."ownerId"
      WHERE l."id" <> ${exclude}
        AND (
          l."nameKey" = ${key}
          OR similarity(l."nameKey", ${key}) >= ${SIMILARITY_THRESHOLD}
          OR (length(${key}) >= 4 AND l."nameKey" LIKE ${pattern})
          OR (length(l."nameKey") >= 4 AND ${key} LIKE '%' || l."nameKey" || '%')
        )
      ORDER BY (l."nameKey" = ${key}) DESC, similarity(l."nameKey", ${key}) DESC
      LIMIT ${SIMILAR_LIMIT}
    `;

    return rows.map((r) => ({
      leadId: r.id,
      customerName: r.customerName,
      departmentCode: r.code as DepartmentCode,
      ownerId: r.ownerId,
      ownerName: r.ownerName,
      ownerRole: r.ownerRole as UserRole,
      identical: r.identical,
    }));
  }

  async listOwners(departmentId: string): Promise<LeadOwnerSummary[]> {
    const groups = await this.db.lead.groupBy({
      by: ['ownerId'],
      where: { departmentId },
      _count: { _all: true },
    });
    if (!groups.length) return [];
    const users = await this.db.user.findMany({
      where: { id: { in: groups.map((g) => g.ownerId) } },
      select: { id: true, fullName: true, isDisabled: true },
      orderBy: { fullName: 'asc' },
    });
    const counts = new Map(groups.map((g) => [g.ownerId, g._count._all]));
    return users.map((u) => ({ ...u, leadCount: counts.get(u.id) ?? 0 }));
  }

  async findIdsByOwner(ownerId: string, departmentId: string): Promise<string[]> {
    const rows = await this.db.lead.findMany({ where: { ownerId, departmentId }, select: { id: true } });
    return rows.map((r) => r.id);
  }

  async reassign(leadIds: string[], toOwnerId: string): Promise<number> {
    if (!leadIds.length) return 0;
    const { count } = await this.db.lead.updateMany({
      where: { id: { in: leadIds } },
      data: { ownerId: toOwnerId },
    });
    return count;
  }

  async delete(id: string): Promise<void> {
    // Contacts and comments go with it (onDelete: Cascade).
    await this.db.lead.delete({ where: { id } });
  }

  async listComments(leadId: string): Promise<LeadComment[]> {
    const rows = await this.db.leadComment.findMany({
      where: { leadId },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
    return rows.map((r) => ({ id: r.id, leadId: r.leadId, author: r.author, body: r.body, createdAt: r.createdAt }));
  }

  async addComment(leadId: string, authorId: string, body: string): Promise<LeadComment> {
    const r = await this.db.leadComment.create({
      data: { leadId, authorId, body },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
    return { id: r.id, leadId: r.leadId, author: r.author, body: r.body, createdAt: r.createdAt };
  }

  // ─── Mapping ──────────────────────────────────────────────────────────────

  private contactRows(phones: ContactInput[], emails: ContactInput[]) {
    return [
      ...phones.map((c, i) => ({ kind: ContactKind.PHONE, value: c.value, normalized: c.normalized, position: i })),
      ...emails.map((c, i) => ({ kind: ContactKind.EMAIL, value: c.value, normalized: c.normalized, position: i })),
    ];
  }

  private toRecord(row: LeadRow): LeadRecord {
    return {
      id: row.id,
      departmentId: row.departmentId,
      departmentCode: row.department.code as DepartmentCode,
      owner: { ...row.owner, role: row.owner.role as UserRole },

      customerName: row.customerName,
      nameKey: row.nameKey,
      field: row.field as LeadField,
      product: row.product as Product,
      address: row.address,
      phones: row.contacts.filter((c) => c.kind === 'PHONE').map((c) => c.value),
      emails: row.contacts.filter((c) => c.kind === 'EMAIL').map((c) => c.value),

      validated: row.validated,
      validatedAt: row.validatedAt,
      validatedBy: row.validatedBy,

      status: row.status as LeadStatus,
      firstContactAt: row.firstContactAt,
      coldCall: row.coldCall,
      coldEmail: row.coldEmail,
      linkedin: row.linkedin,
      meetingDates: row.meetingDates,
      meetingsOutput: row.meetingsOutput,
      importantNote: row.importantNote as ImportantNote | null,
      notes: row.notes,
      closingStatus: row.closingStatus as ClosingStatus | null,
      closingDate: row.closingDate,
      openings: row.openings,

      commentCount: row._count.comments,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
