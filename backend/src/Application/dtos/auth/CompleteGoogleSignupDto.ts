import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { UserRole } from '../../../Domain/enums/UserRole';

/*
  Step 2 of the Google signup flow.

  Google covers step 1 (identity), so there is no password here. The identity
  arrives instead inside setupToken — a short-lived, single-purpose JWT minted
  by the OAuth callback for a Google account that does not exist yet. No User
  row is created until this request succeeds, so abandoning the form leaves
  nothing behind.
*/
export class CompleteGoogleSignupDto {
  @IsString()
  @IsNotEmpty({ message: 'Signup session is missing. Start again from the login page.' })
  setupToken!: string;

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

  @IsOptional()
  @IsString()
  requestedTeamLeaderId?: string | null;

  // Required when requestedRole is VP. See SignupDto.setupCode.
  @IsOptional()
  @IsString()
  setupCode?: string;
}
