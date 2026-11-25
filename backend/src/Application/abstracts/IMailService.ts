/*
  Contract for sending transactional email. Defined in Application so use
  cases depend only on this abstraction; the SMTP implementation lives in
  Infrastructure.
*/
export interface IMailService {
  // Send a one-time password for a password reset.
  sendOtp(email: string, otp: string): Promise<void>;
}
