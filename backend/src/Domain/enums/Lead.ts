/*
  The CRM's fixed vocabularies (spec §7.3). Mirrors the Prisma enums; the
  domain owns its own copy so nothing above Infrastructure imports Prisma.

  Fixed in code by decision (spec §7.3, "fixed in code for now"). The labels
  people see live in the frontend; these are the stored values.
*/

export enum LeadStatus {
  STRANGER = 'STRANGER',
  CONTACTED = 'CONTACTED',
  INTERESTED = 'INTERESTED',
  SIGNED = 'SIGNED',
  REJECTED = 'REJECTED',
  NEXT_SALES_PEAK = 'NEXT_SALES_PEAK',
}

export enum LeadField {
  COMPANY = 'COMPANY',
  STARTUP = 'STARTUP',
  TRAINING_CENTER = 'TRAINING_CENTER',
  STORE = 'STORE',
  AGENCY = 'AGENCY',
  PRIVATE_UNIVERSITY = 'PRIVATE_UNIVERSITY',
  NGO = 'NGO',
  GYM = 'GYM',
  PUBLIC_ORG = 'PUBLIC_ORG',
  ART_CLUB = 'ART_CLUB',
  SCHOOL = 'SCHOOL',
  CULTURAL_CENTER = 'CULTURAL_CENTER',
}

export enum ImportantNote {
  RESPONSIBLE_NOT_THERE = 'RESPONSIBLE_NOT_THERE',
  UNSURE_NEEDS_ANOTHER_MEETING = 'UNSURE_NEEDS_ANOTHER_MEETING',
  WRONG_NUMBER = 'WRONG_NUMBER',
  NO_BUDGET = 'NO_BUDGET',
  DID_NOT_PICK_UP = 'DID_NOT_PICK_UP',
  NOT_INTERESTED = 'NOT_INTERESTED',
}

export enum ClosingStatus {
  CLOSED_WON = 'CLOSED_WON',
  CLOSED_LOST = 'CLOSED_LOST',
  CLOSING_WITHOUT_CONTINUING = 'CLOSING_WITHOUT_CONTINUING',
  FORM_SENT = 'FORM_SENT',
  FORM_FILLED = 'FORM_FILLED',
}

export enum ContactKind {
  PHONE = 'PHONE',
  EMAIL = 'EMAIL',
}
