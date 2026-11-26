import { apiClient } from './apiClient';
import type { DateWindow } from '@/components/dashboard/DateRangePresetFilter';
import type { BdDashboard, DepartmentDashboard, LeadStats } from '@/types/dashboard';

export const dashboardService = {
  async mine(window: DateWindow): Promise<LeadStats> {
    const { data } = await apiClient.get<LeadStats>('/dashboard/me', { params: window });
    return data;
  },
  async department(code: string, window: DateWindow, ownerId?: string): Promise<DepartmentDashboard> {
    const { data } = await apiClient.get<DepartmentDashboard>(`/dashboard/department/${code}`, {
      params: { ...window, ...(ownerId ? { ownerId } : {}) },
    });
    return data;
  },
  async bd(window: DateWindow, department?: string): Promise<BdDashboard> {
    const { data } = await apiClient.get<BdDashboard>('/dashboard/bd', {
      params: { ...window, ...(department ? { department } : {}) },
    });
    return data;
  },
};
