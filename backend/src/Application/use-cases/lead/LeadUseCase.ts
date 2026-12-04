import {
  ContactInput,
  ILeadRepository,
  LeadChanges,
  LeadOwnerSummary,
} from '../../../Domain/abstracts/ILeadRepository';
import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { CRM_DEPARTMENTS, DepartmentCode, Product, SALES_DEPARTMENTS } from '../../../Domain/enums/Department';
import { AccountStatus } from '../../../Domain/enums/AccountStatus';
import { ClosingStatus } from '../../../Domain/enums/Lead';
import { UserRole } from '../../../Domain/enums/UserRole';
import { isValidEmail, isValidPhone, nameKey, normalizeEmail, normalizePhone, TRACKING_FIELDS, isTrackingOpen, needsValidation } from '../../../Domain/services/LeadRules';
import { ContactConflict, LeadRecord, SimilarLead } from '../../../Domain/types/Lead';
import { AppError } from '../../errors/AppError';
import {
  AddCommentDto,
  CreateLeadDto,
  DuplicateCheckDto,
  ReassignLeadDto,
  UpdateLeadDto,
} from '../../dtos/lead/LeadDtos';
import { LeadMapper, LeadResponse, LeadCommentResponse } from '../../mappers/LeadMapper';
import { LeadAccessPolicy, LeadViewer } from './LeadAccessPolicy';

export interface LeadCaller {
  id: string;
  role: UserRole;
  departmentId: string | null;
}

export interface LeadListOptions {
  search?: string;
  status?: string;
  field?: string;
  validated?: boolean;
  address?: string;
  page?: number;
  pageSize?: number;
}

export interface LeadPageResponse {
  data: LeadResponse[];
  total: number;
  contacted: number;
  page: number;
  pageSize: number;
}

export interface DuplicateCheckResult {
  // Leads already holding one of these phones or emails. A warning: one
  // person can own two businesses, so the save may still go ahead.
  contacts: ContactConflict[];
  // Same or close name, no shared contact: also a warning.
  similar: SimilarLead[];
}

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

/*
  The CRM (spec §7).

  Every decision about what may change, and what changes by itself, is made
  here, before anything reaches the repository. The repository writes what
  it is given; nothing below this line knows that a cold call is one-way or
  that a closing date is set once.
*/
export class LeadUseCase {
  constructor(
    private readonly leads: ILeadRepository,
    private readonly auth: IAuthRepository,
  ) {}

  // ─── Creating ─────────────────────────────────────────────────────────────

  async create(caller: LeadCaller, dto: CreateLeadDto): Promise<LeadResponse> {
    const viewer = await this.viewer(caller);
    if (!LeadAccessPolicy.canCreate(viewer)) {
      throw new AppError('Only members, team leaders and VPs of IGV, IGT and BD add leads', 403);
    }

    const department = viewer.departmentCode!;
    const product = this.productFor(department, dto.product);
    const { phones, emails } = this.prepareContacts(dto.phones ?? [], dto.emails ?? []);
    await this.assertNotSameLead(caller.id, nameKey(dto.customerName), phones, emails);

    const record = await this.leads.create({
        departmentId: caller.departmentId!,
        ownerId: caller.id,
        customerName: dto.customerName.trim(),
        nameKey: nameKey(dto.customerName),
        field: dto.field,
        product,
        address: this.cleanText(dto.address),
      phones,
      emails,
    });
    return LeadMapper.toResponse(record, viewer);
  }

  /*
    What the Add dialog asks before saving (spec §7.5).

    Exposes the department and owner of a lead the caller may not otherwise
    see. That is deliberate: "this lead belongs to Amira in IGV Department"
    is the message the spec asks for, and without it a member has no way to
    find out whose customer they have just phoned.
  */
  async checkDuplicates(caller: LeadCaller, dto: DuplicateCheckDto): Promise<DuplicateCheckResult> {
    const viewer = await this.viewer(caller);
    if (!LeadAccessPolicy.canCreate(viewer)) {
      throw new AppError('Only people who add leads can check for duplicates', 403);
    }

    const phones = (dto.phones ?? []).filter((p) => p.trim()).map(normalizePhone);
    const emails = (dto.emails ?? []).filter((e) => e.trim()).map(normalizeEmail);
    const key = dto.customerName ? nameKey(dto.customerName) : '';

    const [contacts, similar] = await Promise.all([
      phones.length || emails.length
        ? this.leads.findContactConflicts(phones, emails, dto.excludeLeadId)
        : Promise.resolve([]),
      key.length >= 2
        ? this.leads.findSimilarNames(key, dto.excludeLeadId)
        : Promise.resolve([]),
    ]);

    // A lead that shares a contact is already listed; naming it again as
    // "similar" would only repeat it.
    const sharing = new Set(contacts.map((c) => c.leadId));
    return {
      // Same contact and same name: the very same lead, said as such.
      contacts: contacts.map((c) => ({ ...c, sameName: key.length >= 2 && nameKey(c.customerName) === key })),
      similar: similar.filter((s) => !sharing.has(s.leadId)),
    };
  }

  // ─── Reading ──────────────────────────────────────────────────────────────

  /** The caller's own CRM. */
  async listMine(caller: LeadCaller, options: LeadListOptions): Promise<LeadPageResponse> {
    const viewer = await this.viewer(caller);
    if (!LeadAccessPolicy.canCreate(viewer)) {
      throw new AppError('Only members, team leaders and VPs of IGV, IGT and BD keep a CRM', 403);
    }

    const page = Math.max(1, options.page ?? 1);
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? DEFAULT_PAGE_SIZE));
    const result = await this.leads.list({
      ownerId: caller.id,
      search: options.search?.trim() || undefined,
      status: options.status as never,
      field: options.field as never,
      validated: options.validated,
      address: options.address?.trim() || undefined,
      page,
      pageSize,
    });

    return {
      data: result.data.map((r) => LeadMapper.toResponse(r, viewer)),
      total: result.total,
      contacted: result.contacted,
      page,
      pageSize,
    };
  }

  /*
    A department's whole CRM (spec §6, §9): its TLs and VP, BD for IGV and
    IGT, the LCP and the Admin. Everyone sees every column; what each may
    change is in each lead's permissions.
  */
  async listDepartment(
    caller: LeadCaller,
    code: string,
    options: LeadListOptions & { ownerId?: string; ownerLeft?: boolean },
  ): Promise<LeadPageResponse> {
    const viewer = await this.viewer(caller);
    const { departmentId } = await this.visibleDepartment(viewer, code);

    const page = Math.max(1, options.page ?? 1);
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? DEFAULT_PAGE_SIZE));
    const result = await this.leads.list({
      departmentId,
      ownerId: options.ownerId,
      ownerLeft: options.ownerLeft,
      search: options.search?.trim() || undefined,
      status: options.status as never,
      field: options.field as never,
      validated: options.validated,
      address: options.address?.trim() || undefined,
      page,
      pageSize,
    });

    return {
      data: result.data.map((r) => LeadMapper.toResponse(r, viewer)),
      total: result.total,
      contacted: result.contacted,
      page,
      pageSize,
    };
  }

  /** Who owns leads in a department, leavers included, for the member filter. */
  async listOwners(caller: LeadCaller, code: string): Promise<LeadOwnerSummary[]> {
    const viewer = await this.viewer(caller);
    const { departmentId } = await this.visibleDepartment(viewer, code);
    return this.leads.listOwners(departmentId);
  }

  async get(caller: LeadCaller, id: string): Promise<LeadResponse> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);
    return LeadMapper.toResponse(lead, viewer);
  }

  // ─── Changing ─────────────────────────────────────────────────────────────

  async update(caller: LeadCaller, id: string, dto: UpdateLeadDto): Promise<LeadResponse> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);

    if (!LeadAccessPolicy.canEdit(viewer, lead)) {
      throw new AppError('Only the person who added this lead can edit it', 403);
    }

    const changes: LeadChanges = {};
    this.applyIdentity(lead, dto, changes);
    this.applyContacts(lead, dto, changes);
    this.applyTracking(lead, dto, changes);
    this.assertOpeningsForClosedWon(lead, changes);

    // A rename or new contacts must not turn it into another lead.
    if (changes.nameKey !== undefined || changes.phones || changes.emails) {
      await this.assertNotSameLead(
        lead.owner.id,
        changes.nameKey ?? lead.nameKey,
        changes.phones ?? lead.phones.map((v) => ({ value: v, normalized: normalizePhone(v) })),
        changes.emails ?? lead.emails.map((v) => ({ value: v, normalized: normalizeEmail(v) })),
        lead.id,
      );
    }

    if (Object.keys(changes).length === 0) return LeadMapper.toResponse(lead, viewer);

    const updated = await this.leads.update(id, changes);
    return LeadMapper.toResponse(updated, viewer);
  }

  /*
    Validating or un-validating a lead (spec §7.4).

    Un-validating keeps every tracking field as it is; they simply lock
    again. Nothing is thrown away by a validator changing their mind.
  */
  async setValidation(caller: LeadCaller, id: string, validated: boolean): Promise<LeadResponse> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);

    if (!needsValidation(lead)) {
      throw new AppError("A VP's leads don't need validation", 409);
    }
    if (!LeadAccessPolicy.canValidate(viewer, lead)) {
      throw new AppError(
        lead.owner.id === viewer.id
          ? 'A lead is validated by someone other than the person who added it'
          : 'Only BD, the department VP or the LCP can validate leads',
        403,
      );
    }
    if (lead.validated === validated) return LeadMapper.toResponse(lead, viewer);

    const updated = await this.leads.setValidation(id, validated, viewer.id);
    return LeadMapper.toResponse(updated, viewer);
  }

  // ─── Ownership ────────────────────────────────────────────────────────────

  /*
    Hands a leaver's lead to someone still in the department (spec §7.6).
    With `allOfOwner`, every lead the leaver had in this department moves in
    one go — someone leaving rarely leaves one lead behind.

    The new owner must be active, in the lead's own department, and someone
    who keeps a CRM (member, TL or VP). Validation and tracking stay as they
    are: the lead's history moves with it.
  */
  async reassign(
    caller: LeadCaller,
    id: string,
    dto: ReassignLeadDto,
  ): Promise<{ moved: number; lead: LeadResponse }> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);

    if (!LeadAccessPolicy.canReassign(viewer, lead)) {
      throw new AppError(
        lead.owner.isDisabled
          ? "Only this department's team leaders and VP can reassign its leads"
          : 'A lead can only be reassigned once its owner has left',
        403,
      );
    }

    const target = await this.reassignTarget(dto.toOwnerId, lead);

    const ids = dto.allOfOwner ? await this.leads.findIdsByOwner(lead.owner.id, lead.departmentId) : [lead.id];
    const moved = await this.leads.reassign(ids, target.id);
    const updated = (await this.leads.findById(lead.id))!;
    return { moved, lead: LeadMapper.toResponse(updated, viewer) };
  }

  /*
    The leads ticked in a leaver's Team CRM, all to one person. Same rules as
    one at a time: each must be reassignable by the caller (owner has left,
    caller is that department's TL or VP), all in one department, and the
    new owner an active member, TL or VP there.
  */
  async reassignMany(
    caller: LeadCaller,
    dto: { leadIds: string[]; toOwnerId: string },
  ): Promise<{ moved: number; toOwnerName: string }> {
    const viewer = await this.viewer(caller);
    const ids = [...new Set(dto.leadIds)];
    const leads = await Promise.all(ids.map((id) => this.loadVisible(viewer, id)));

    for (const lead of leads) {
      if (!LeadAccessPolicy.canReassign(viewer, lead)) {
        throw new AppError(
          lead.owner.isDisabled
            ? "Only this department's team leaders and VP can reassign its leads"
            : `“${lead.customerName}” can't be reassigned: its owner hasn't left`,
          403,
        );
      }
    }
    const first = leads[0]!;
    if (leads.some((l) => l.departmentId !== first.departmentId)) {
      throw new AppError('Reassign leads of one department at a time', 400);
    }

    const target = await this.reassignTarget(dto.toOwnerId, first);
    const moved = await this.leads.reassign(ids, target.id);
    return { moved, toOwnerName: target.fullName };
  }

  // Who may take over a lead: an active member, TL or VP of its department.
  private async reassignTarget(toOwnerId: string, lead: LeadRecord) {
    const target = await this.auth.findById(toOwnerId);
    const keepsCrm = (r: UserRole) => r === UserRole.MEMBER || r === UserRole.TEAM_LEADER || r === UserRole.VP;
    if (
      !target ||
      target.isDisabled ||
      target.status !== AccountStatus.ACTIVE ||
      target.departmentId !== lead.departmentId ||
      !keepsCrm(target.role)
    ) {
      throw new AppError(`Choose an active member of ${lead.departmentCode}`, 400);
    }
    return target;
  }

  /*
    For a lead added in the wrong department: deleted here, added again in
    the right one (spec §7.6). Owner only, and only while unvalidated.
  */
  async delete(caller: LeadCaller, id: string): Promise<void> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);

    if (!LeadAccessPolicy.canDelete(viewer, lead)) {
      throw new AppError(
        lead.owner.id !== viewer.id
          ? 'Only the person who added this lead can delete it'
          : 'A validated lead can’t be deleted. Ask a validator to un-validate it first.',
        403,
      );
    }
    await this.leads.delete(id);
  }

  // ─── Comments ─────────────────────────────────────────────────────────────

  async listComments(caller: LeadCaller, id: string): Promise<LeadCommentResponse[]> {
    const viewer = await this.viewer(caller);
    await this.loadVisible(viewer, id);
    const comments = await this.leads.listComments(id);
    return comments.map(LeadMapper.toCommentResponse);
  }

  async addComment(caller: LeadCaller, id: string, dto: AddCommentDto): Promise<LeadCommentResponse> {
    const viewer = await this.viewer(caller);
    const lead = await this.loadVisible(viewer, id);
    if (!LeadAccessPolicy.canComment(viewer, lead)) {
      throw new AppError('You cannot comment on this lead', 403);
    }
    const body = dto.body.trim();
    if (!body) throw new AppError('Write something first', 400);

    const comment = await this.leads.addComment(id, viewer.id, body);
    return LeadMapper.toCommentResponse(comment);
  }

  // ─── Identity ─────────────────────────────────────────────────────────────

  private applyIdentity(lead: LeadRecord, dto: UpdateLeadDto, changes: LeadChanges): void {
    if (dto.customerName !== undefined) {
      const name = dto.customerName.trim();
      if (name.length < 2) throw new AppError('Customer name must be at least 2 characters', 400);
      if (name !== lead.customerName) {
        changes.customerName = name;
        changes.nameKey = nameKey(name);
      }
    }
    if (dto.field !== undefined && dto.field !== lead.field) changes.field = dto.field;
    if (dto.product !== undefined) {
      const product = this.productFor(lead.departmentCode, dto.product);
      if (product !== lead.product) changes.product = product;
    }
    if (dto.address !== undefined) {
      const address = this.cleanText(dto.address);
      if (address !== lead.address) changes.address = address;
    }
  }

  /*
    Phones and emails are replaced as a set when either is sent. The rule
    that a lead keeps at least one way to reach it is checked on the result,
    so removing the last phone is fine as long as an email remains.
  */
  private applyContacts(lead: LeadRecord, dto: UpdateLeadDto, changes: LeadChanges): void {
    if (dto.phones === undefined && dto.emails === undefined) return;

    const { phones, emails } = this.prepareContacts(
      dto.phones ?? lead.phones,
      dto.emails ?? lead.emails,
    );

    if (dto.phones !== undefined) changes.phones = phones;
    if (dto.emails !== undefined) changes.emails = emails;
  }

  // ─── Tracking ─────────────────────────────────────────────────────────────

  private applyTracking(lead: LeadRecord, dto: UpdateLeadDto, changes: LeadChanges): void {
    const touched = TRACKING_FIELDS.filter((f) => dto[f] !== undefined);
    if (touched.length === 0) return;

    if (!isTrackingOpen(lead)) {
      throw new AppError(
        "This lead hasn't been validated yet. Tracking opens once BD, your VP or the LCP validates it.",
        409,
      );
    }

    if (dto.status !== undefined && dto.status !== lead.status) {
      changes.status = dto.status;
      changes.statusChangedAt = new Date();
    }

    /*
      The cold call is one-way, and it is the one thing that dates the first
      contact (spec §7.2). Email and LinkedIn can be ticked and unticked
      freely and set no date.
    */
    if (dto.coldCall !== undefined && dto.coldCall !== lead.coldCall) {
      if (!dto.coldCall) throw new AppError("A cold call can't be undone once it is ticked", 400);
      changes.coldCall = true;
      if (!lead.firstContactAt) changes.firstContactAt = new Date();
    }
    // Dated for the dashboards; unticking takes the date away with it.
    if (dto.coldEmail !== undefined && dto.coldEmail !== lead.coldEmail) {
      changes.coldEmail = dto.coldEmail;
      changes.coldEmailAt = dto.coldEmail ? new Date() : null;
    }
    if (dto.linkedin !== undefined && dto.linkedin !== lead.linkedin) {
      changes.linkedin = dto.linkedin;
      changes.linkedinAt = dto.linkedin ? new Date() : null;
    }

    if (dto.meetingDates !== undefined) changes.meetingDates = this.cleanMeetingDates(dto.meetingDates);
    if (dto.meetingsOutput !== undefined) changes.meetingsOutput = this.cleanText(dto.meetingsOutput);
    if (dto.importantNote !== undefined) changes.importantNote = dto.importantNote ?? null;
    if (dto.notes !== undefined) changes.notes = this.cleanText(dto.notes);

    /*
      The closing date is set the first time a closing status is chosen and
      then never moves (spec §7.2) — not when the status changes, and not if
      it is cleared. It records when the lead first reached a close.
    */
    if (dto.closingStatus !== undefined) {
      changes.closingStatus = dto.closingStatus ?? null;
      if (dto.closingStatus && !lead.closingDate) changes.closingDate = new Date();
    }
    if (dto.openings !== undefined) changes.openings = dto.openings ?? null;
  }

  /*
    A lead closed as won has to say how many openings it brought (spec §7.2).
    Checked on the lead as it will be after the change, so setting the
    status and the number in the same save works, and clearing the number on
    a won lead is refused.
  */
  private assertOpeningsForClosedWon(lead: LeadRecord, changes: LeadChanges): void {
    const status = changes.closingStatus !== undefined ? changes.closingStatus : lead.closingStatus;
    const openings = changes.openings !== undefined ? changes.openings : lead.openings;
    if (status === ClosingStatus.CLOSED_WON && (!openings || openings < 1)) {
      throw new AppError('Enter the number of openings for a lead that was closed won', 400);
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async viewer(caller: LeadCaller): Promise<LeadViewer> {
    const departmentCode = caller.departmentId
      ? await this.auth.findDepartmentCode(caller.departmentId)
      : null;
    return { id: caller.id, role: caller.role, departmentCode };
  }

  private async visibleDepartment(
    viewer: LeadViewer,
    code: string,
  ): Promise<{ departmentId: string; code: DepartmentCode }> {
    const upper = code.toUpperCase() as DepartmentCode;
    if (!SALES_DEPARTMENTS.includes(upper)) throw new AppError('Only IGV, IGT and BD keep a CRM', 404);
    if (!LeadAccessPolicy.canViewDepartment(viewer, upper)) {
      throw new AppError(`You can't view the ${upper} CRM`, 403);
    }
    const departmentId = await this.auth.findDepartmentIdByCode(upper);
    if (!departmentId) throw new AppError('That department does not exist', 404);
    return { departmentId, code: upper };
  }

  /*
    A lead the caller may not see answers 404, not 403. "Forbidden" would
    confirm the id exists, and lead ids end up in URLs and screenshots.
  */
  private async loadVisible(viewer: LeadViewer, id: string): Promise<LeadRecord> {
    const lead = await this.leads.findById(id);
    if (!lead || !LeadAccessPolicy.canView(viewer, lead)) {
      throw new AppError('Lead not found', 404);
    }
    return lead;
  }

  /*
    The product a lead carries (spec §3). An IGV lead is always GV and the
    form does not ask; an IGT lead must say GTa or GTe, which is the one
    column the IGT CRM has and the IGV one does not.
  */
  private productFor(department: DepartmentCode, requested: Product | undefined): Product | null {
    // BD's own sales leads have no product (for now).
    if (department === DepartmentCode.BD) return null;
    if (department === DepartmentCode.IGV) return Product.GV;
    if (requested !== Product.GTA && requested !== Product.GTE) {
      throw new AppError('Choose the product: GTa or GTe', 400);
    }
    return requested;
  }

  /*
    Checks and normalises the contacts of a lead. Duplicates within the lead
    are collapsed rather than refused — typing the same number twice is a
    slip, not a conflict — and the lead must keep at least one way to reach
    it (spec §8).
  */
  private prepareContacts(
    rawPhones: string[],
    rawEmails: string[],
  ): { phones: ContactInput[]; emails: ContactInput[] } {
    const phones = this.dedupe(
      rawPhones
        .map((p) => p.trim())
        .filter(Boolean)
        .map((value) => {
          if (!isValidPhone(value)) {
            throw new AppError(`"${value}" is not a valid phone number: it needs 8 digits`, 400);
          }
          return { value, normalized: normalizePhone(value) };
        }),
    );
    const emails = this.dedupe(
      rawEmails
        .map((e) => e.trim())
        .filter(Boolean)
        .map((value) => {
          if (!isValidEmail(value)) throw new AppError(`"${value}" is not a valid email address`, 400);
          return { value, normalized: normalizeEmail(value) };
        }),
    );

    if (phones.length === 0 && emails.length === 0) {
      throw new AppError('Add at least one phone number or email', 400);
    }
    return { phones, emails };
  }

  private dedupe(contacts: ContactInput[]): ContactInput[] {
    const seen = new Set<string>();
    return contacts.filter((c) => (seen.has(c.normalized) ? false : (seen.add(c.normalized), true)));
  }

  /*
    The one hard duplicate (spec 7.5): same name AND at least one shared
    phone or email is the same lead, so it can't be added twice. A shared
    contact alone, or a similar name alone, is only a warning (one person can
    own two businesses).
  */
  private async assertNotSameLead(
    actorId: string,
    key: string,
    phones: ContactInput[],
    emails: ContactInput[],
    excludeLeadId?: string,
  ): Promise<void> {
    if (!phones.length && !emails.length) return;
    const conflicts = await this.leads.findContactConflicts(
      phones.map((p) => p.normalized),
      emails.map((e) => e.normalized),
      excludeLeadId,
    );
    const same = conflicts.find((c) => nameKey(c.customerName) === key);
    if (!same) return;
    const position: Record<string, string> = { VP: 'VP', TEAM_LEADER: 'Team Leader', MEMBER: 'Member' };
    throw new AppError(
      same.ownerId === actorId
        ? 'This lead already exists in your CRM.'
        : `This lead already exists in ${same.ownerName}’s CRM (${position[same.ownerRole] ?? same.ownerRole}, ${same.departmentCode}).`,
      409,
    );
  }

  private cleanText(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  /*
    Meeting dates are calendar days. Stored as midnight UTC so a date never
    slides to the day before for someone west of Greenwich, kept in order,
    and a day entered twice counts once — the number of meetings is the
    length of this list (spec §7.2).
  */
  private cleanMeetingDates(raw: string[]): Date[] {
    const days = new Set(raw.map((d) => d.slice(0, 10)));
    return [...days].sort().map((d) => new Date(`${d}T00:00:00.000Z`));
  }
}
