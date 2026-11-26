import { DepartmentCode } from '../enums/Department';
import { ClosingStatus, LeadStatus } from '../enums/Lead';

/*
  How the dashboards count (spec §10). Pure functions over plain rows, so
  My, Team, Global and BD all count the same way and the rules can be
  tested without a database.

  Two readings of every figure:

  All time  where things stand now. The funnel is cumulative: a signed lead
            was contacted and interested on the way, so it counts in all
            three bars and they can only fall.

  A period  what happened inside it, each figure by the date of its own
            event: leads by when they were added, cold calls by the first
            contact date, meetings by their dates, closings by the closing
            date, a status by when it was set. These need not nest — the
            lead signed today was called last month — so the funnel becomes
            "activity" and rates can pass 100%.

  "Waiting for validation" is always now: a queue has no history.
*/

export interface DateWindow {
  from: Date; // inclusive
  to: Date; // inclusive (end of the last day)
}

export interface DashboardLeadRow {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerDisabled: boolean;
  departmentCode: DepartmentCode;
  field: string;
  address: string | null;
  createdAt: Date;
  status: LeadStatus;
  statusChangedAt: Date | null;
  firstContactAt: Date | null;
  coldCall: boolean;
  coldEmail: boolean;
  coldEmailAt: Date | null;
  linkedin: boolean;
  linkedinAt: Date | null;
  meetingDates: Date[];
  closingStatus: ClosingStatus | null;
  closingDate: Date | null;
  openings: number | null;
  validated: boolean;
  // False for a VP's own leads, which skip validation.
  needsValidation: boolean;
  validatedAt: Date | null;
  validatedById: string | null;
  validatedByName: string | null;
}

export interface Count<T extends string = string> {
  key: T;
  count: number;
}

export type FunnelStage = 'LEADS' | 'CONTACTED' | 'INTERESTED' | 'SIGNED';

export interface LeadStats {
  summary: {
    leads: number;
    coldCalls: number;
    meetings: number;
    signed: number;
    closedWon: number;
    openings: number;
    waiting: number;
  };
  funnel: Count<FunnelStage>[];
  rates: { contactedRate: number; interestedRate: number; signedRate: number };
  statusBreakdown: Count<LeadStatus>[];
  virtualSales: { coldCall: number; coldEmail: number; linkedin: number };
  closings: Count<ClosingStatus>[];
  fields: Count[];
  addresses: Count[];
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

const within = (d: Date | null | undefined, w?: DateWindow): boolean =>
  !!d && (!w || (d >= w.from && d <= w.to));

// Statuses that mean the lead was reached at some point.
export const REACHED_STATUSES = [
  LeadStatus.CONTACTED,
  LeadStatus.INTERESTED,
  LeadStatus.SIGNED,
  LeadStatus.REJECTED,
  LeadStatus.NEXT_SALES_PEAK,
];
const REACHED = new Set<LeadStatus>([
  LeadStatus.CONTACTED,
  LeadStatus.INTERESTED,
  LeadStatus.SIGNED,
  LeadStatus.REJECTED,
  LeadStatus.NEXT_SALES_PEAK,
]);

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

function tally<T extends string>(values: (T | null | undefined)[], order?: readonly T[]): Count<T>[] {
  const counts = new Map<T, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  const keys = order ? order.filter((k) => counts.has(k)) : [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
  return keys.map((key) => ({ key, count: counts.get(key)! }));
}

export function computeLeadStats(rows: DashboardLeadRow[], w?: DateWindow): LeadStats {
  const period = !!w;

  // Leads "in" the figure: all of them, or those added in the period.
  const added = period ? rows.filter((r) => within(r.createdAt, w)) : rows;

  const coldCalled = rows.filter((r) => (period ? within(r.firstContactAt, w) : r.coldCall));
  const emailed = rows.filter((r) => (period ? within(r.coldEmailAt, w) : r.coldEmail));
  const linked = rows.filter((r) => (period ? within(r.linkedinAt, w) : r.linkedin));

  const meetings = rows.reduce(
    (n, r) => n + (period ? r.meetingDates.filter((d) => within(d, w)).length : r.meetingDates.length),
    0,
  );

  // A status counts in a period when it was set in it.
  const statusSet = (r: DashboardLeadRow) => !period || within(r.statusChangedAt, w);
  const signed = rows.filter((r) => r.status === LeadStatus.SIGNED && statusSet(r));

  const closed = rows.filter((r) => r.closingStatus && (period ? within(r.closingDate, w) : true));
  const won = closed.filter((r) => r.closingStatus === ClosingStatus.CLOSED_WON);

  // Funnel: cumulative over all time; separate events in a period.
  const contacted = period
    ? rows.filter((r) => within(r.firstContactAt, w) || within(r.coldEmailAt, w) || within(r.linkedinAt, w))
    : rows.filter((r) => REACHED.has(r.status) || r.coldCall || r.coldEmail || r.linkedin);
  const interested = rows.filter(
    (r) =>
      (period ? r.status === LeadStatus.INTERESTED : r.status === LeadStatus.INTERESTED || r.status === LeadStatus.SIGNED) &&
      statusSet(r),
  );

  const funnel: Count<FunnelStage>[] = [
    { key: 'LEADS', count: added.length },
    { key: 'CONTACTED', count: contacted.length },
    { key: 'INTERESTED', count: interested.length },
    { key: 'SIGNED', count: signed.length },
  ];

  return {
    summary: {
      leads: added.length,
      coldCalls: coldCalled.length,
      meetings,
      signed: signed.length,
      closedWon: won.length,
      openings: won.reduce((n, r) => n + (r.openings ?? 0), 0),
      waiting: rows.filter((r) => r.needsValidation && !r.validated).length,
    },
    funnel,
    rates: {
      contactedRate: pct(contacted.length, added.length),
      interestedRate: pct(interested.length, contacted.length),
      signedRate: pct(signed.length, interested.length),
    },
    statusBreakdown: tally(
      rows.filter((r) => (period ? within(r.statusChangedAt, w) : true)).map((r) => r.status),
      Object.values(LeadStatus),
    ),
    virtualSales: { coldCall: coldCalled.length, coldEmail: emailed.length, linkedin: linked.length },
    closings: tally(closed.map((r) => r.closingStatus), Object.values(ClosingStatus)),
    fields: tally(added.map((r) => r.field)),
    addresses: tally(added.map((r) => r.address?.trim() || null)),
  };
}

/** One row per person who owns leads in scope, ranked by the page. */
export function computeLeaderboard(rows: DashboardLeadRow[], w?: DateWindow): MemberStats[] {
  const byOwner = new Map<string, DashboardLeadRow[]>();
  for (const r of rows) byOwner.set(r.ownerId, [...(byOwner.get(r.ownerId) ?? []), r]);

  return [...byOwner.values()].map((own) => {
    const s = computeLeadStats(own, w).summary;
    return {
      memberId: own[0]!.ownerId,
      fullName: own[0]!.ownerName,
      left: own[0]!.ownerDisabled,
      leads: s.leads,
      coldCalls: s.coldCalls,
      meetings: s.meetings,
      signed: s.signed,
      closedWon: s.closedWon,
      openings: s.openings,
    };
  });
}

export interface ValidationStats {
  /** Now, per department. */
  waiting: Count<DepartmentCode>[];
  /** Validated (and still validated) in scope / in the period. */
  validated: number;
  byDepartment: Count<DepartmentCode>[];
  byValidator: { validatorId: string; fullName: string; count: number }[];
}

/*
  BD's view of validation (spec §10). Counts leads that are validated now,
  by when and by whom; a lead un-validated since drops out, because what is
  recorded is the validation that stands.
*/
export function computeValidationStats(rows: DashboardLeadRow[], w?: DateWindow): ValidationStats {
  const done = rows.filter((r) => r.validated && within(r.validatedAt, w));
  const validators = new Map<string, { validatorId: string; fullName: string; count: number }>();
  for (const r of done) {
    if (!r.validatedById) continue;
    const v = validators.get(r.validatedById) ?? { validatorId: r.validatedById, fullName: r.validatedByName ?? '—', count: 0 };
    v.count++;
    validators.set(r.validatedById, v);
  }
  const order = [DepartmentCode.IGV, DepartmentCode.IGT];
  return {
    waiting: order.map((key) => ({ key, count: rows.filter((r) => r.departmentCode === key && r.needsValidation && !r.validated).length })),
    validated: done.length,
    byDepartment: order.map((key) => ({ key, count: done.filter((r) => r.departmentCode === key).length })),
    byValidator: [...validators.values()].sort((a, b) => b.count - a.count),
  };
}

// ─── EXPA applications (spec §11) ───────────────────────────────────────────

export interface DashboardApplicationRow {
  status: string;
  homeLc: string | null;
  homeMc: string | null;
  backgrounds: string[];
  appliedAt: Date;
  dateApproved: Date | null;
  dateRealized: Date | null;
}

export interface ExpaStats {
  applicants: number;
  approvals: number;
  realizations: number;
  homeMcs: Count[];
  homeLcs: Count[];
  backgrounds: Count[];
}

const APPROVED_OR_BEYOND = new Set(['approved', 'realized', 'finished', 'completed']);
const REALIZED_OR_BEYOND = new Set(['realized', 'finished', 'completed']);

/*
  Applications by when they were made; approvals and realisations by their
  own dates, counting only those that still stand (a broken approval drops
  out). The breakdowns describe the applicants in scope.
*/
export function computeExpaStats(rows: DashboardApplicationRow[], w?: DateWindow): ExpaStats {
  const applied = rows.filter((r) => within(r.appliedAt, w));
  return {
    applicants: applied.length,
    approvals: rows.filter((r) => APPROVED_OR_BEYOND.has(r.status) && within(r.dateApproved, w)).length,
    realizations: rows.filter((r) => REALIZED_OR_BEYOND.has(r.status) && within(r.dateRealized, w)).length,
    homeMcs: tally(applied.map((r) => r.homeMc)),
    homeLcs: tally(applied.map((r) => r.homeLc)),
    backgrounds: tally(applied.flatMap((r) => r.backgrounds)),
  };
}
