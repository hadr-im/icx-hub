import { apiClient } from './apiClient';
import type {
  Application,
  ApplicationFilterOptions,
  ApplicationFilters,
  ApplicationPage,
  ApplicationTracking,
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
