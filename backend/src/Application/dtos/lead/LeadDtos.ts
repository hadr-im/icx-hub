import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength, ArrayMinSize } from 'class-validator';
import { Product } from '../../../Domain/enums/Department';
import { ClosingStatus, ImportantNote, LeadField, LeadStatus } from '../../../Domain/enums/Lead';

/*
  Request shapes for the CRM. These check form only — types, lengths,
  enums. Whether a value is allowed at all (a tracking field on an
  unvalidated lead, a cold call being unticked, a duplicate number) is a rule
  of the use case, which is where it can be explained.
*/

// A lead rarely has more than two or three; ten stops a pasted list.
const MAX_CONTACTS = 10;

export class CreateLeadDto {
  @IsString()
  @MinLength(2, { message: 'Customer name must be at least 2 characters' })
  @MaxLength(200)
  customerName!: string;

  @IsEnum(LeadField, { message: 'Choose a field' })
  field!: LeadField;

  // Required for IGT (GTa or GTe); ignored for IGV, where it is always GV.
  @IsOptional()
  @IsEnum(Product, { message: 'Choose a product' })
  product?: Product;

  // A listed place or free text (spec §7.3).
  @IsOptional()
  @IsString()
  @MaxLength(120)
  address?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  phones?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  emails?: string[];
}

/*
  A partial update. A key that is absent is left alone; a key sent as null
  clears the field. That difference is why every property is optional and
  the use case checks `!== undefined` rather than truthiness.
*/
export class UpdateLeadDto {
  // ── identity ──
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Customer name must be at least 2 characters' })
  @MaxLength(200)
  customerName?: string;

  @IsOptional()
  @IsEnum(LeadField, { message: 'Choose a field' })
  field?: LeadField;

  @IsOptional()
  @IsEnum(Product, { message: 'Choose a product' })
  product?: Product;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  address?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  phones?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  emails?: string[];

  // ── tracking ──
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @IsOptional()
  @IsBoolean()
  coldCall?: boolean;

  @IsOptional()
  @IsBoolean()
  coldEmail?: boolean;

  @IsOptional()
  @IsBoolean()
  linkedin?: boolean;

  // ISO dates (YYYY-MM-DD); the list replaces the stored one.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsDateString({}, { each: true })
  meetingDates?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  meetingsOutput?: string | null;

  @IsOptional()
  @IsEnum(ImportantNote)
  importantNote?: ImportantNote | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @IsOptional()
  @IsEnum(ClosingStatus)
  closingStatus?: ClosingStatus | null;

  @IsOptional()
  @IsInt({ message: 'Number of openings must be a whole number' })
  @Min(1, { message: 'Number of openings must be at least 1' })
  openings?: number | null;
}

export class DuplicateCheckDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  customerName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  phones?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_CONTACTS)
  @IsString({ each: true })
  emails?: string[];

  // The lead being edited, so it is never flagged as its own duplicate.
  @IsOptional()
  @IsString()
  excludeLeadId?: string;
}

export class SetValidationDto {
  @IsBoolean()
  validated!: boolean;
}

export class ReassignLeadDto {
  @IsString()
  @MinLength(1, { message: 'Choose who takes the lead over' })
  toOwnerId!: string;

  // Move every lead the leaver had in the department, not just this one.
  @IsOptional()
  @IsBoolean()
  allOfOwner?: boolean;
}

/** Several of a leaver's leads at once, ticked in their Team CRM. */
export class ReassignLeadsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Tick at least one lead' })
  @ArrayMaxSize(500)
  @IsString({ each: true })
  leadIds!: string[];

  @IsString()
  @MinLength(1, { message: 'Choose who takes the leads over' })
  toOwnerId!: string;
}

export class AddCommentDto {
  @IsString()
  @MinLength(1, { message: 'Write something first' })
  @MaxLength(2000)
  body!: string;
}

export class ListLeadsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @IsOptional()
  @IsEnum(LeadField)
  field?: LeadField;

  // 'true' | 'false' from the query string
  @IsOptional()
  @IsString()
  validated?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  pageSize?: string;
}
