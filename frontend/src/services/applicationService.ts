import { apiClient } from './apiClient';
import type {
  Application,
  ApplicationFilterOptions,
  ApplicationFilters,
  ApplicationPage,
  ApplicationTracking,
  ManualApplicantPayload,
} from '@/types/application';
import type { LeadComment } from '@/types/lead';

export const APPLICATION_PAGE_SIZE = 50;

export const applicationService = {
  async applicants(code: string, filters: ApplicationFilters, page: number): Promise<ApplicationPage> {
    const { data } = await apiClient.get<ApplicationPage>(`/applications/${code}`, {
      params: { ...filters, page, pageSize: APPLICATION_PAGE_SIZE },
    });
    return data;
  },
  async approved(code: string, filters: ApplicationFilters, page: number): Promise<ApplicationPage> {
    const { data } = await apiClient.get<ApplicationPage>(`/applications/${code}/approved`, {
      params: { ...filters, page, pageSize: APPLICATION_PAGE_SIZE },
    });
    return data;
  },
  async mine(code: string, filters: ApplicationFilters, page: number): Promise<ApplicationPage> {
    const { data } = await apiClient.get<ApplicationPage>(`/applications/${code}/mine`, {
      params: { ...filters, page, pageSize: APPLICATION_PAGE_SIZE },
    });
    return data;
  },
  async updateTracking(id: string, changes: Partial<ApplicationTracking>): Promise<Application> {
    const { data } = await apiClient.patch<Application>(`/applications/item/${id}/tracking`, changes);
    return data;
  },
  async manual(code: string, filters: ApplicationFilters, page: number, linked: boolean): Promise<ApplicationPage> {
    const { data } = await apiClient.get<ApplicationPage>(`/applications/${code}/manual`, {
      params: { ...filters, page, pageSize: APPLICATION_PAGE_SIZE, ...(linked ? { linked: 'true' } : {}) },
    });
    return data;
  },
  async createManual(code: string, payload: ManualApplicantPayload): Promise<Application> {
    const { data } = await apiClient.post<Application>(`/applications/${code}/manual`, payload);
    return data;
  },
  async updateManual(id: string, payload: ManualApplicantPayload): Promise<Application> {
    const { data } = await apiClient.patch<Application>(`/applications/item/${id}/manual`, payload);
    return data;
  },
  async deleteManual(id: string): Promise<void> {
    await apiClient.delete(`/applications/item/${id}/manual`);
  },
  async linkable(code: string, search: string): Promise<ApplicationPage> {
    const { data } = await apiClient.get<ApplicationPage>(`/applications/${code}/linkable`, {
      params: { pageSize: 50, ...(search ? { search } : {}) },
    });
    return data;
  },
  async linkCandidates(id: string): Promise<Application[]> {
    const { data } = await apiClient.get<{ data: Application[] }>(`/applications/item/${id}/link-candidates`);
    return data.data;
  },
  async link(id: string, manualId: string): Promise<Application> {
    const { data } = await apiClient.post<Application>(`/applications/item/${id}/link`, { manualId });
    return data;
  },
  async unlink(id: string): Promise<Application> {
    const { data } = await apiClient.delete<Application>(`/applications/item/${id}/link`);
    return data;
  },
  async filterOptions(code: string, page: 'applicants' | 'approved'): Promise<ApplicationFilterOptions> {
    const { data } = await apiClient.get<ApplicationFilterOptions>(`/applications/${code}/options`, { params: { page } });
    return data;
  },
  async assign(id: string, memberId: string | null): Promise<Application> {
    const { data } = await apiClient.put<Application>(`/applications/item/${id}/member`, { memberId });
    return data;
  },
  // Same shape as lead comments, so the comment sheet serves both.
  async comments(id: string): Promise<LeadComment[]> {
    const { data } = await apiClient.get<{ data: (LeadComment & { applicationId: string })[] }>(
      `/applications/item/${id}/comments`,
    );
    return data.data.map((c) => ({ ...c, leadId: c.applicationId }));
  },
  async addComment(id: string, body: string): Promise<void> {
    await apiClient.post(`/applications/item/${id}/comments`, { body });
  },
};
