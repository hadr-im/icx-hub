/*
  The duplicate check's answer as plain sentences, one per lead (spec 7.5).
  All of them are warnings: one person can own two businesses with the same
  phone, so the user may still go ahead.

    same name and contact   "This lead already exists in …"
    same phone / email      "A lead with the same phone number exists in …"
    same or similar name    "A lead with a similar name exists in …"

  "…" is "your CRM", or "Amira Haddad's CRM (Member, IGV)".

  The first is an error (the server refuses it: it's the same lead); the
  rest are warnings the user may go past with "Add anyway".
*/
import type { DuplicateCheckResult } from '@/types/lead';

const POSITION: Record<string, string> = { VP: 'VP', TEAM_LEADER: 'Team Leader', MEMBER: 'Member' };

interface Owner {
  ownerId: string;
  ownerName: string;
  ownerRole: string;
  departmentCode: string;
}

const whose = (o: Owner, myId: string | undefined) =>
  o.ownerId === myId
    ? 'your CRM'
    : `${o.ownerName}’s CRM (${POSITION[o.ownerRole] ?? o.ownerRole}, ${o.departmentCode})`;

export interface DuplicateFindings {
  // Same name and a shared contact: can't be added.
  errors: string[];
  // Anything else: may go ahead.
  warnings: string[];
}

export function duplicateFindings(result: DuplicateCheckResult, myId: string | undefined): DuplicateFindings {
  const errors: string[] = [];
  const lines: string[] = [];

  // One line per lead, saying which of its contacts matched.
  const byLead = new Map<string, { owner: Owner; phone: boolean; email: boolean; sameName: boolean }>();
  for (const c of result.contacts) {
    const entry = byLead.get(c.leadId) ?? { owner: c, phone: false, email: false, sameName: false };
    if (c.kind === 'PHONE') entry.phone = true;
    else entry.email = true;
    if (c.sameName) entry.sameName = true;
    byLead.set(c.leadId, entry);
  }
  for (const { owner, phone, email, sameName } of byLead.values()) {
    const mine = owner.ownerId === myId;
    const where = whose(owner, myId);
    if (sameName) {
      errors.push(`This lead already exists in ${where}.`);
      continue;
    }
    const what = phone && email ? 'phone number and email' : phone ? 'phone number' : 'email';
    lines.push(`A lead with the same ${what} ${mine ? 'already exists' : 'exists'} in ${where}.`);
  }

  for (const s of result.similar) {
    if (byLead.has(s.leadId)) continue;
    const mine = s.ownerId === myId;
    lines.push(
      `A lead with ${s.identical ? 'the same' : 'a similar'} name ${mine ? 'already exists' : 'exists'} in ${whose(s, myId)}.`,
    );
  }
  return { errors, warnings: lines };
}
