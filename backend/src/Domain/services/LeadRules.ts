/*
  Rules about leads that hold whoever is asking and wherever it is stored.

  Pure functions only: no database, no request. Everything here is the kind
  of rule that, if it lived in two places, would end up meaning two different
  things — what counts as "the same phone number" above all.
*/

import { ContactKind } from '../enums/Lead';

// ─── Contacts ───────────────────────────────────────────────────────────────

/*
  A phone number as it is compared, never as it is shown.

  Digits only, with a leading 216 or 00216 dropped when what remains is a
  full eight-digit number, so `+216 98 779 977`, `98 779 977` and `98779977`
  are all the same customer (spec §7.5). The 216 is only removed when eight
  digits are left, so a number that merely begins with those digits is not
  mangled.
*/
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const withoutCountry = digits.replace(/^(00)?216/, '');
  return withoutCountry.length === 8 ? withoutCountry : digits;
}

/** A Tunisian number: eight digits once normalised. */
export function isValidPhone(raw: string): boolean {
  return /^\d{8}$/.test(normalizePhone(raw));
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/*
  A deliberately plain check. The aim is to catch a typo like a missing @,
  not to adjudicate the RFC: an address this rejects is one nobody could
  have meant.
*/
export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function normalizeContact(kind: ContactKind, raw: string): string {
  return kind === ContactKind.PHONE ? normalizePhone(raw) : normalizeEmail(raw);
}

// ─── Names ──────────────────────────────────────────────────────────────────

/*
  A customer name as the similar-name warning compares it.

  Case, accents, punctuation and runs of spaces are dropped, so
  "École Al-Amal" and "ecole al amal" meet. Only ever compared, never shown,
  and never used to block: generic names repeat, so a name match warns and a
  phone or email match is what refuses (spec §7.5).
*/
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

// ─── Which fields can be edited when ────────────────────────────────────────

/*
  A VP's own leads skip validation altogether: the VP runs the department,
  so nobody vets their leads. BD and the others still see them and can
  comment, but there is nothing to validate.
*/
export function needsValidation(lead: { owner: { role: string }; departmentCode?: string }): boolean {
  // BD's own sales leads skip it too: BD are the validators.
  return lead.owner.role !== 'VP' && lead.departmentCode !== 'BD';
}

/** Whether a lead's tracking fields can be filled in. */
export function isTrackingOpen(lead: { validated: boolean; owner: { role: string }; departmentCode?: string }): boolean {
  return lead.validated || !needsValidation(lead);
}

/*
  Spec §7.1. Identity fields can be edited by the owner at any time. Tracking
  fields stay locked until the lead is validated, because tracking a
  customer nobody has vetted is work that may have to be thrown away.
*/
export const IDENTITY_FIELDS = [
  'customerName',
  'field',
  'product',
  'address',
  'phones',
  'emails',
] as const;

export const TRACKING_FIELDS = [
  'status',
  'coldCall',
  'coldEmail',
  'linkedin',
  'meetingDates',
  'meetingsOutput',
  'importantNote',
  'notes',
  'closingStatus',
  'openings',
] as const;

export type IdentityField = (typeof IDENTITY_FIELDS)[number];
export type TrackingField = (typeof TRACKING_FIELDS)[number];
