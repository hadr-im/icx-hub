import { LeadComment, LeadRecord } from '../../Domain/types/Lead';
import { isTrackingOpen, needsValidation } from '../../Domain/services/LeadRules';
import { LeadAccessPolicy, LeadViewer } from '../use-cases/lead/LeadAccessPolicy';

/*
  What the client receives for a lead. Carries, alongside the columns, what
  this viewer may do with it — so the table greys out exactly what the API
  would refuse, and the rule lives in one place (LeadAccessPolicy).
*/
export interface LeadResponse {
  id: string;
  departmentCode: string;
  owner: { id: string; fullName: string; isDisabled: boolean };

  customerName: string;
  field: string;
  product: string | null;
  address: string | null;
  phones: string[];
  emails: string[];

  validated: boolean;
  // False for a VP's own leads: nothing to validate.
  needsValidation: boolean;
  // Validated, or owned by a VP: tracking can be filled in.
  trackingOpen: boolean;
  validatedAt: string | null;
  validatedBy: { id: string; fullName: string } | null;

  status: string;
  firstContactAt: string | null;
  coldCall: boolean;
  coldEmail: boolean;
  linkedin: boolean;
  meetingDates: string[];
  meetingsCount: number;
  meetingsOutput: string | null;
  importantNote: string | null;
  notes: string | null;
  closingStatus: string | null;
  closingDate: string | null;
  openings: number | null;

  commentCount: number;
  createdAt: string;
  updatedAt: string;

  permissions: {
    canEdit: boolean;
    canValidate: boolean;
    canComment: boolean;
    canReassign: boolean;
    canDelete: boolean;
  };
}

export interface LeadCommentResponse {
  id: string;
  leadId: string;
  author: { id: string; fullName: string; avatarUrl: string | null };
  body: string;
  createdAt: string;
}

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);
const day = (d: Date): string => d.toISOString().slice(0, 10);

export const LeadMapper = {
  toResponse(lead: LeadRecord, viewer: LeadViewer): LeadResponse {
    return {
      id: lead.id,
      departmentCode: lead.departmentCode,
      owner: lead.owner,

      customerName: lead.customerName,
      field: lead.field,
      product: lead.product,
      address: lead.address,
      phones: lead.phones,
      emails: lead.emails,

      validated: lead.validated,
      needsValidation: needsValidation(lead),
      trackingOpen: isTrackingOpen(lead),
      validatedAt: iso(lead.validatedAt),
      validatedBy: lead.validatedBy,

      status: lead.status,
      firstContactAt: iso(lead.firstContactAt),
      coldCall: lead.coldCall,
      coldEmail: lead.coldEmail,
      linkedin: lead.linkedin,
      meetingDates: lead.meetingDates.map(day),
      meetingsCount: lead.meetingDates.length,
      meetingsOutput: lead.meetingsOutput,
      importantNote: lead.importantNote,
      notes: lead.notes,
      closingStatus: lead.closingStatus,
      closingDate: iso(lead.closingDate),
      openings: lead.openings,

      commentCount: lead.commentCount,
      createdAt: lead.createdAt.toISOString(),
      updatedAt: lead.updatedAt.toISOString(),

      permissions: {
        canEdit: LeadAccessPolicy.canEdit(viewer, lead),
        canValidate: LeadAccessPolicy.canValidate(viewer, lead),
        canComment: LeadAccessPolicy.canComment(viewer, lead),
        canReassign: LeadAccessPolicy.canReassign(viewer, lead),
        canDelete: LeadAccessPolicy.canDelete(viewer, lead),
      },
    };
  },

  toCommentResponse(c: LeadComment): LeadCommentResponse {
    return {
      id: c.id,
      leadId: c.leadId,
      author: c.author,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    };
  },
};
