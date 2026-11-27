// leadService.ts — the CRM's API calls. Composed by the hooks in useLeads.

import { apiClient } from './apiClient';
import type {
  CreateLeadPayload,
  DuplicateCheckResult,
  Lead,
  LeadComment,
  LeadFilters,
  LeadOwner,
  LeadPage,
  UpdateLeadPayload,
} from '@/types/lead';

export const PAGE_SIZE = 50;

export const leadService = {
  async listMine(filters: LeadFilters, page: number): Promise<LeadPage> {
    const { data } = await apiClient.get<LeadPage>('/leads/mine', {
      params: { ...filters, page, pageSize: PAGE_SIZE },
    });
    return data;
  },

  async listDepartment(code: string, filters: LeadFilters, page: number): Promise<LeadPage> {
    const { data } = await apiClient.get<LeadPage>(`/leads/department/${code}`, {
      params: { ...filters, page, pageSize: PAGE_SIZE },
    });
    return data;
  },

  async listOwners(code: string): Promise<LeadOwner[]> {
    const { data } = await apiClient.get<{ data: LeadOwner[] }>(`/leads/department/${code}/owners`);
    return data.data;
  },

  async reassign(id: string, toOwnerId: string, allOfOwner: boolean): Promise<{ moved: number; lead: Lead }> {
    const { data } = await apiClient.put<{ moved: number; lead: Lead }>(`/leads/${id}/owner`, { toOwnerId, allOfOwner });
    return data;
  },

  async reassignMany(leadIds: string[], toOwnerId: string): Promise<{ moved: number; toOwnerName: string }> {
    const { data } = await apiClient.post<{ moved: number; toOwnerName: string }>('/leads/reassign', { leadIds, toOwnerId });
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/leads/${id}`);
  },

  async create(payload: CreateLeadPayload): Promise<Lead> {
    const { data } = await apiClient.post<Lead>('/leads', payload);
    return data;
  },

  async checkDuplicates(payload: {
    customerName?: string;
    phones?: string[];
    emails?: string[];
    excludeLeadId?: string;
  }): Promise<DuplicateCheckResult> {
    const { data } = await apiClient.post<DuplicateCheckResult>('/leads/duplicate-check', payload);
    return data;
  },

  async update(id: string, payload: UpdateLeadPayload): Promise<Lead> {
    const { data } = await apiClient.patch<Lead>(`/leads/${id}`, payload);
    return data;
  },

  async setValidation(id: string, validated: boolean): Promise<Lead> {
    const { data } = await apiClient.put<Lead>(`/leads/${id}/validation`, { validated });
    return data;
  },

  async listComments(id: string): Promise<LeadComment[]> {
    const { data } = await apiClient.get<{ data: LeadComment[] }>(`/leads/${id}/comments`);
    return data.data;
  },

  async addComment(id: string, body: string): Promise<LeadComment> {
    const { data } = await apiClient.post<LeadComment>(`/leads/${id}/comments`, { body });
    return data;
  },
};

// The API's own message when it has one — they are written to be shown.
export function apiMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return message && message !== 'Validation failed' ? message : fallback;
}
