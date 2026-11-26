import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  Matches,
} from 'class-validator';
import { UserRole } from '../../../Domain/enums/UserRole';

/*
  Payload for the two-step signup form, submitted in ONE request once both
  steps are filled in. Submitting per-step would leave orphaned half-created
  accounts behind whenever someone abandons the form at step 2.

  The requested* fields are named deliberately: they are what the applicant
  ASKED for. Nothing here is granted. Signup stores them on User.requested and
  leaves the account PENDING until a VP approves it.
*/
export class SignupDto {
  // Step 1 — identity

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;

  // Step 2 — requested placement in the organisation

  /*
    A Tunisian mobile number: exactly eight digits, nothing else — no spaces,
    no +216. Stored as text, not a number, so a leading zero would survive.
  */
  @Matches(/^\d{8}$/, { message: 'Phone number must be exactly 8 digits' })
  phone!: string;

  @IsEnum(UserRole, { message: 'Select a valid position' })
  requestedRole!: UserRole;

  /*
    Omitted by an LCP or Admin, who oversee every department and so belong to
    none at sign-up. Required for every
    other role, which AccessRequestValidator enforces once the role is known.
  */
  @IsOptional()
  @IsString()
  requestedDepartmentId?: string | null;

  /*
    Only meaningful when requestedRole is MEMBER. Null or omitted means "I do
    not know yet" — the approving VP fills it in. Nullable because a member may
    sign up before their Team Leader has an account.
  */
  @IsOptional()
  @IsString()
  requestedTeamLeaderId?: string | null;

  /*
    Required when requestedRole is VP, LCP or ADMIN (spec §5).

    Nobody sits above those posts to approve them, so this code stands in for
    the approval: the right code activates the account immediately, and
    nothing else does.
  */
  @IsOptional()
  @IsString()
  setupCode?: string;
}
