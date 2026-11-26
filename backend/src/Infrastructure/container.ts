/*
  Manual dependency-injection container.

  The one place concrete Infrastructure is plugged into Application use
  cases. Presentation imports the finished use cases from here; nothing
  constructs its own dependencies.
*/
import { AuthRepository } from './repositories/AuthRepository';
import { BcryptService } from './services/BcryptService';
import { JwtService } from './jwt/JwtService';
import { MailService } from './services/MailService';
import { AuthUseCase } from '../Application/use-cases/auth/AuthUseCase';
import { UpdateProfileUseCase } from '../Application/use-cases/user/UpdateProfileUseCase';
import { ChangePasswordUseCase } from '../Application/use-cases/user/ChangePasswordUseCase';
import { UserManagementUseCase } from '../Application/use-cases/user/UserManagementUseCase';
import { AccountApprovalUseCase } from '../Application/use-cases/user/AccountApprovalUseCase';
import { MemberManagementUseCase } from '../Application/use-cases/user/MemberManagementUseCase';
import { SignupOptionsUseCase } from '../Application/use-cases/user/SignupOptionsUseCase';
import { DepartmentUseCase } from '../Application/use-cases/department/DepartmentUseCase';
import { LeadRepository } from './repositories/LeadRepository';
import { LeadUseCase } from '../Application/use-cases/lead/LeadUseCase';
import { DashboardRepository } from './repositories/DashboardRepository';
import { DashboardUseCase } from '../Application/use-cases/dashboard/DashboardUseCase';

// ── Infrastructure ───────────────────────────────────────────────────────────
const authRepository = new AuthRepository();
const bcryptService = new BcryptService();
const jwtService = new JwtService();
const mailService = new MailService();
const leadRepository = new LeadRepository();
const dashboardRepository = new DashboardRepository();

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authUseCase = new AuthUseCase(authRepository, bcryptService, jwtService, mailService);
export const signupOptionsUseCase = new SignupOptionsUseCase(authRepository);

// ── Accounts ─────────────────────────────────────────────────────────────────
export const updateProfileUseCase = new UpdateProfileUseCase(authRepository);
export const changePasswordUseCase = new ChangePasswordUseCase(authRepository, bcryptService);
export const userManagementUseCase = new UserManagementUseCase(authRepository);
export const accountApprovalUseCase = new AccountApprovalUseCase(authRepository);
export const memberManagementUseCase = new MemberManagementUseCase(authRepository);

// ── Departments ──────────────────────────────────────────────────────────────
export const departmentUseCase = new DepartmentUseCase(authRepository);

// ── CRM ──────────────────────────────────────────────────────────────────────
export const leadUseCase = new LeadUseCase(leadRepository, authRepository);

// ── Dashboards ───────────────────────────────────────────────────────────────
export const dashboardUseCase = new DashboardUseCase(dashboardRepository, authRepository);

export { jwtService };
