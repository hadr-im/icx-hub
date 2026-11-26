// Dashboard queries. All under ['dashboard'], which lead edits invalidate.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboardService';
import type { DateWindow } from '@/components/dashboard/DateRangePresetFilter';

export function useMyDashboard(window: DateWindow) {
  return useQuery({
    queryKey: ['dashboard', 'me', window],
    queryFn: () => dashboardService.mine(window),
    placeholderData: keepPreviousData,
  });
}

export function useDepartmentDashboard(code: string | null, window: DateWindow, ownerId?: string | null) {
  return useQuery({
    queryKey: ['dashboard', 'department', code, ownerId ?? 'all', window],
    queryFn: () => dashboardService.department(code!, window, ownerId ?? undefined),
    enabled: !!code,
    placeholderData: keepPreviousData,
  });
}

export function useBdDashboard(window: DateWindow, department?: string) {
  return useQuery({
    queryKey: ['dashboard', 'bd', department ?? 'all', window],
    queryFn: () => dashboardService.bd(window, department),
    placeholderData: keepPreviousData,
  });
}
