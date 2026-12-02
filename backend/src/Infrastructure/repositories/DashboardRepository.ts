import { PrismaClient } from '@prisma/client';
import { DashboardScope, IDashboardRepository } from '../../Domain/abstracts/IDashboardRepository';
import { DashboardApplicationRow, DashboardLeadRow } from '../../Domain/services/DashboardMath';
import { DepartmentCode } from '../../Domain/enums/Department';
import { ClosingStatus, LeadStatus } from '../../Domain/enums/Lead';
import { prisma } from '../Database/PrismaService';

export class DashboardRepository implements IDashboardRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  findApplicationRows(departmentIds: string[]): Promise<DashboardApplicationRow[]> {
    return this.db.application.findMany({
      where: { departmentId: { in: departmentIds }, manual: false },
      select: {
        status: true,
        homeLc: true,
        homeMc: true,
        backgrounds: true,
        appliedAt: true,
        dateApproved: true,
        dateRealized: true,
      },
    });
  }

  async findLeadRows(scope: DashboardScope): Promise<DashboardLeadRow[]> {
    const rows = await this.db.lead.findMany({
      where: {
        departmentId: { in: scope.departmentIds },
        ...(scope.ownerId ? { ownerId: scope.ownerId } : {}),
      },
      select: {
        id: true,
        ownerId: true,
        owner: { select: { fullName: true, isDisabled: true, role: true } },
        department: { select: { code: true } },
        field: true,
        address: true,
        createdAt: true,
        status: true,
        statusChangedAt: true,
        firstContactAt: true,
        coldCall: true,
        coldEmail: true,
        coldEmailAt: true,
        linkedin: true,
        linkedinAt: true,
        meetingDates: true,
        closingStatus: true,
        closingDate: true,
        openings: true,
        validated: true,
        validatedAt: true,
        validatedById: true,
        validatedBy: { select: { fullName: true } },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      ownerId: r.ownerId,
      ownerName: r.owner.fullName,
      ownerDisabled: r.owner.isDisabled,
      needsValidation: r.owner.role !== 'VP' && r.department.code !== 'BD',
      departmentCode: r.department.code as DepartmentCode,
      field: r.field,
      address: r.address,
      createdAt: r.createdAt,
      status: r.status as LeadStatus,
      statusChangedAt: r.statusChangedAt,
      firstContactAt: r.firstContactAt,
      coldCall: r.coldCall,
      coldEmail: r.coldEmail,
      coldEmailAt: r.coldEmailAt,
      linkedin: r.linkedin,
      linkedinAt: r.linkedinAt,
      meetingDates: r.meetingDates,
      closingStatus: r.closingStatus as ClosingStatus | null,
      closingDate: r.closingDate,
      openings: r.openings,
      validated: r.validated,
      validatedAt: r.validatedAt,
      validatedById: r.validatedById,
      validatedByName: r.validatedBy?.fullName ?? null,
    }));
  }
}
