import { UserRole, canSwitchDepartment } from '../../../Domain/enums/UserRole';
import { DepartmentCode, CRM_DEPARTMENTS, SALES_DEPARTMENTS } from '../../../Domain/enums/Department';
import { LeadRecord } from '../../../Domain/types/Lead';
import { needsValidation } from '../../../Domain/services/LeadRules';

/*
  Who may do what with a lead (spec §6). Every lead endpoint asks here and
  nowhere else, so the table in the spec and the behaviour of the API cannot
  drift apart one endpoint at a time.

  | Action       | Member | TL   | VP   | LCP | Admin | BD        |
  |--------------|--------|------|------|-----|-------|-----------|
  | create       | ✓      | ✓    | ✓    | —   | —     | —         |
  | view         | own    | dept | dept | all | all   | IGV + IGT |
  | edit         | own    | own  | own  | —   | —     | —         |
  | comment      | own    | dept | dept | all | all   | IGV + IGT |
  | validate     | —      | —    | dept | all | ✗     | IGV + IGT |
  | reassign*    | —      | dept | dept | —   | —     | —         |
  | delete**     | own    | own  | own  | —   | —     | —         |

  *  only when the owner has left (account disabled)
  ** only while unvalidated (spec §7.6)

  Two rules worth stating because they are easy to "fix" by accident:

  - Only the owner ever edits. A VP reading their department's CRM sees
    everything and can comment on anything, but changes nothing — the lead
    is the member's work and the record of it is theirs.
  - The Admin cannot validate, though they can see every lead. Validation is
    a sales judgement, made by BD, the department's VP or the LCP.
*/

export interface LeadViewer {
  id: string;
  role: UserRole;
  /** The viewer's own department; for the LCP and Admin, the one selected. */
  departmentCode: DepartmentCode | null;
}

const isBd = (v: LeadViewer) => !canSwitchDepartment(v.role) && v.departmentCode === DepartmentCode.BD;
const sameDepartment = (v: LeadViewer, lead: LeadRecord) => v.departmentCode === lead.departmentCode;
const isOwner = (v: LeadViewer, lead: LeadRecord) => v.id === lead.owner.id;

export const LeadAccessPolicy = {
  /** Members, team leaders and VPs of IGV, IGT and BD: each keeps their own CRM. */
  canCreate(v: LeadViewer): boolean {
    if (!v.departmentCode || !SALES_DEPARTMENTS.includes(v.departmentCode)) return false;
    return (
      v.role === UserRole.MEMBER || v.role === UserRole.TEAM_LEADER || v.role === UserRole.VP
    );
  },

  canView(v: LeadViewer, lead: LeadRecord): boolean {
    if (isOwner(v, lead)) return true;
    if (canSwitchDepartment(v.role)) return true;
    if (isBd(v)) return CRM_DEPARTMENTS.includes(lead.departmentCode);
    return (
      sameDepartment(v, lead) && (v.role === UserRole.TEAM_LEADER || v.role === UserRole.VP)
    );
  },

  canEdit(v: LeadViewer, lead: LeadRecord): boolean {
    return isOwner(v, lead);
  },

  /*
    A whole department's CRM: its TLs and VP, BD for IGV and IGT, the LCP and
    Admin. BD's own (its people's sales CRMs) is for the LCP and Admin only.
  */
  canViewDepartment(v: LeadViewer, department: DepartmentCode): boolean {
    if (!SALES_DEPARTMENTS.includes(department)) return false;
    if (canSwitchDepartment(v.role)) return true;
    if (department === DepartmentCode.BD) return false;
    if (isBd(v)) return true;
    return (
      v.departmentCode === department && (v.role === UserRole.TEAM_LEADER || v.role === UserRole.VP)
    );
  },

  /*
    Only a lead whose owner has left (spec §7.6), by that department's TL or
    VP, or by the LCP or Admin (any department). A lead with an active owner
    stays theirs: reassignment is for continuity, not for moving work around.
  */
  canReassign(v: LeadViewer, lead: LeadRecord): boolean {
    if (!lead.owner.isDisabled) return false;
    if (v.role === UserRole.LCP || v.role === UserRole.ADMIN) return true;
    return sameDepartment(v, lead) && (v.role === UserRole.TEAM_LEADER || v.role === UserRole.VP);
  },

  /*
    The owner, while nobody has validated it. Deleting exists for one case —
    a lead added in the wrong department (spec §7.6) — and a validated lead
    has to be un-validated first, so a validator has agreed to let it go.
  */
  canDelete(v: LeadViewer, lead: LeadRecord): boolean {
    return isOwner(v, lead) && !lead.validated;
  },

  canComment(v: LeadViewer, lead: LeadRecord): boolean {
    return LeadAccessPolicy.canView(v, lead);
  },

  /*
    Never the owner: a lead is validated by someone other than the person
    asking for it to be. Never the Admin. Otherwise the LCP, BD, and the VP
    of the lead's own department.
  */
  canValidate(v: LeadViewer, lead: LeadRecord): boolean {
    if (!needsValidation(lead)) return false;
    if (isOwner(v, lead)) return false;
    if (v.role === UserRole.ADMIN) return false;
    if (v.role === UserRole.LCP) return true;
    if (isBd(v)) return CRM_DEPARTMENTS.includes(lead.departmentCode);
    return v.role === UserRole.VP && sameDepartment(v, lead);
  },
};
