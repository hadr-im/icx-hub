/*
  The duplicate check's answer as plain sentences, one per lead (spec 7.5).
  Both kinds are warnings: one person can own two businesses with the same
  phone, so the user may still go ahead.
*/
import type { DuplicateCheckResult } from '@/types/lead';

export function duplicateWarnings(result: DuplicateCheckResult, myId: string | undefined): string[] {
  const lines: string[] = [];
  const seen = new Set<string>();

  for (const c of result.contacts) {
    if (seen.has(c.leadId)) continue;
    seen.add(c.leadId);
    lines.push(
      c.ownerId === myId
        ? 'This lead already exists in your CRM.'
        : `This lead belongs to ${c.ownerName} in ${c.departmentCode} Department.`,
    );
  }
  for (const s of result.similar) {
    if (seen.has(s.leadId)) continue;
    seen.add(s.leadId);
    lines.push(
      s.ownerId === myId
        ? `A similar lead, “${s.customerName}”, is already in your CRM.`
        : `A similar lead, “${s.customerName}”, belongs to ${s.ownerName} in ${s.departmentCode} Department.`,
    );
  }
  return lines;
}
