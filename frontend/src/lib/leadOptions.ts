/*
  The CRM's fixed lists (spec §7.3): the stored value, the label people see,
  and the pastel tone of its pill. One table per list so the table, the cards,
  the filters and the Add dialog all say the same thing.
*/

import type { SoftBadgeTone } from '@/components/ui/soft-badge';
import type { ClosingStatus, ImportantNote, LeadField, LeadProduct, LeadStatus } from '@/types/lead';

export interface ToneOption<T extends string> {
  value: T;
  label: string;
  tone: SoftBadgeTone;
}

// Tones climb the funnel, as the outgoing app's status pills do.
export const LEAD_STATUSES: ToneOption<LeadStatus>[] = [
  { value: 'STRANGER', label: 'Stranger', tone: 'neutral' },
  { value: 'CONTACTED', label: 'Contacted', tone: 'blue' },
  { value: 'INTERESTED', label: 'Interested', tone: 'bd' },
  { value: 'SIGNED', label: 'Signed', tone: 'green' },
  { value: 'REJECTED', label: 'Rejected', tone: 'red' },
  { value: 'NEXT_SALES_PEAK', label: 'Next sales peak', tone: 'amber' },
];

export const LEAD_FIELDS: { value: LeadField; label: string }[] = [
  { value: 'COMPANY', label: 'Company' },
  { value: 'STARTUP', label: 'Startup' },
  { value: 'TRAINING_CENTER', label: 'Training Center' },
  { value: 'STORE', label: 'Store' },
  { value: 'AGENCY', label: 'Agency' },
  { value: 'PRIVATE_UNIVERSITY', label: 'Private University' },
  { value: 'NGO', label: 'NGO' },
  { value: 'GYM', label: 'Gym' },
  { value: 'PUBLIC_ORG', label: 'Public org' },
  { value: 'ART_CLUB', label: 'Art Club' },
  { value: 'SCHOOL', label: 'School' },
  { value: 'CULTURAL_CENTER', label: 'Cultural Center' },
];

// Listed places; anything else is typed as free text (spec §7.3).
export const ADDRESSES = [
  'Khezema', 'Sahloul', 'Hammem Sousse', 'Novation city', 'Sousse Ville', 'Kalaa Kebira',
  'Kalaa Seghira', 'Jawhra', 'Msaken', 'Bouficha', 'Akouda', 'Hergla', 'Hay Riadh', 'Ksiba',
  'Sidi Bou Ali',
] as const;

export const IMPORTANT_NOTES: ToneOption<ImportantNote>[] = [
  { value: 'RESPONSIBLE_NOT_THERE', label: 'Responsible not there', tone: 'neutral' },
  { value: 'UNSURE_NEEDS_ANOTHER_MEETING', label: 'Unsure (needs another meeting)', tone: 'blue' },
  { value: 'WRONG_NUMBER', label: 'Wrong number', tone: 'red' },
  { value: 'NO_BUDGET', label: 'No budget', tone: 'amber' },
  { value: 'DID_NOT_PICK_UP', label: 'Did not pick up', tone: 'neutral' },
  { value: 'NOT_INTERESTED', label: 'Not interested', tone: 'red' },
];

export const CLOSING_STATUSES: ToneOption<ClosingStatus>[] = [
  { value: 'CLOSED_WON', label: 'Closed won', tone: 'green' },
  { value: 'CLOSED_LOST', label: 'Closed lost', tone: 'red' },
  { value: 'CLOSING_WITHOUT_CONTINUING', label: 'Closing without continuing the process', tone: 'neutral' },
  { value: 'FORM_SENT', label: 'Form Sent', tone: 'blue' },
  { value: 'FORM_FILLED', label: 'Form Filled', tone: 'bd' },
];

// IGT only; an IGV lead is always GV and never asks.
export const IGT_PRODUCTS: { value: Extract<LeadProduct, 'GTA' | 'GTE'>; label: string }[] = [
  { value: 'GTA', label: 'GTa' },
  { value: 'GTE', label: 'GTe' },
];

export function labelOf<T extends string>(list: { value: T; label: string }[], value: T | null | undefined) {
  return value ? (list.find((o) => o.value === value)?.label ?? value) : null;
}

export function toneOf<T extends string>(list: ToneOption<T>[], value: T | null | undefined): SoftBadgeTone {
  return (value && list.find((o) => o.value === value)?.tone) || 'neutral';
}

/** Digits only, a leading 216 dropped — what the server compares (spec §7.5). */
export function cleanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 8 ? digits.replace(/^(00)?216/, '') : digits;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is wrong with a typed phone or email, or null; blank is never wrong. */
export function contactError(kind: 'phone' | 'email', value: string): string | null {
  if (!value.trim()) return null;
  if (kind === 'phone') return cleanPhone(value).length === 8 ? null : 'Needs 8 digits';
  return EMAIL_RE.test(value.trim()) ? null : 'Not a valid email';
}

/**
  contactError for each of a list, plus "already added" on a repeat of an
  earlier entry (compared as the server does: digits for phones, lower case
  for emails).
*/
export function contactErrors(kind: 'phone' | 'email', values: string[]): (string | null)[] {
  const key = (v: string) => (kind === 'phone' ? cleanPhone(v) : v.trim().toLowerCase());
  return values.map((v, i) => {
    const error = contactError(kind, v);
    if (error || !v.trim()) return error;
    const repeat = values.slice(0, i).some((earlier) => earlier.trim() && key(earlier) === key(v));
    return repeat ? (kind === 'phone' ? 'This number is already added' : 'This email is already added') : null;
  });
}
