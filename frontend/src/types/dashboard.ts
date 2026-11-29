// Dashboard shapes, as the API sends them (backend DashboardMath).

import type { ClosingStatus, LeadStatus } from './lead';

export interface KeyCount<T extends string = string> {
  key: T;
  count: number;
}

// What the shared breakdown ring draws.
export interface DimensionCount {
  label: string;
  count: number;
}

export type FunnelStage = 'LEADS' | 'CONTACTED' | 'INTERESTED' | 'SIGNED';

export interface DashboardSummary {
  leads: number;
  coldCalls: number;
  meetings: number;
  signed: number;
  closedWon: number;
  openings: number;
  waiting: number;
}

export interface LeadStats {
  summary: DashboardSummary;
  funnel: KeyCount<FunnelStage>[];
  rates: { contactedRate: number; interestedRate: number; signedRate: number };
  statusBreakdown: KeyCount<LeadStatus>[];
  virtualSales: { coldCall: number; coldEmail: number; linkedin: number };
  closings: KeyCount<ClosingStatus>[];
  fields: KeyCount[];
  addresses: KeyCount[];
}

export interface MemberStats {
  memberId: string;
  fullName: string;
  left: boolean;
  leads: number;
  coldCalls: number;
  meetings: number;
  signed: number;
  closedWon: number;
  openings: number;
}

export interface ExpaStats {
  applicants: number;
  approvals: number;
  realizations: number;
  countries: number;
  lcs: number;
  homeMcs: KeyCount[];
  homeLcs: KeyCount[];
  backgrounds: KeyCount[];
  approvedHomeMcs: KeyCount[];
  approvedHomeLcs: KeyCount[];
  approvedBackgrounds: KeyCount[];
  trends: ExpaTrendPoint[];
}

/** One week or month of EXPA activity. */
export interface ExpaTrendPoint {
  date: string;
  unit: 'week' | 'month';
  applicants: number;
  approvals: number;
  realizations: number;
}

export interface DepartmentDashboard extends LeadStats {
  leaderboard: MemberStats[];
  // Whole-department views only.
  expa: ExpaStats | null;
}

export interface BdDashboard {
  validation: {
    waiting: KeyCount<'IGV' | 'IGT'>[];
    validated: number;
    byDepartment: KeyCount<'IGV' | 'IGT'>[];
    byValidator: { validatorId: string; fullName: string; count: number }[];
  };
  stats: LeadStats;
}
