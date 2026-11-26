/*
  Contract for sending transactional email. Defined in Application so use
  cases depend only on this abstraction; the SMTP implementation lives in
  Infrastructure.
*/
export interface IMailService {
  // Send a one-time password for a password reset.
  sendOtp(email: string, otp: string): Promise<void>;

  /** False when SMTP is not configured: callers skip mail instead of failing. */
  isConfigured(): boolean;

  // A new incoming applicant, to the department's TLs and VP (spec §11).
  sendNewApplicant(to: string[], applicant: NewApplicantMail): Promise<void>;
}

export interface NewApplicantMail {
  fullName: string;
  personId: string;
  phone: string;
  nationality: string;
  homeMc: string;
  homeLc: string;
  product: string; // GV, GTa, GTe
  opportunityId: string | null;
  opportunityTitle: string;
  organisation: string;
}
