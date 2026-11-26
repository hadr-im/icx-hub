import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { applicationService } from '@/services/applicationService';
import { apiMessage } from '@/services/leadService';
import type { ApplicationFilters } from '@/types/application';

export function useApplicants(code: string | null, filters: ApplicationFilters, page: number) {
  return useQuery({
    queryKey: ['applications', 'applicants', code, filters, page],
    queryFn: () => applicationService.applicants(code!, filters, page),
    enabled: !!code,
    placeholderData: keepPreviousData,
  });
}

export function useApproved(code: string | null, filters: ApplicationFilters, page: number) {
  return useQuery({
    queryKey: ['applications', 'approved', code, filters, page],
    queryFn: () => applicationService.approved(code!, filters, page),
    enabled: !!code,
    placeholderData: keepPreviousData,
  });
}

export function useApplicationFilterOptions(code: string | null, page: 'applicants' | 'approved') {
  return useQuery({
    queryKey: ['applications', 'options', code, page],
    queryFn: () => applicationService.filterOptions(code!, page),
    enabled: !!code,
    staleTime: 5 * 60_000,
  });
}

export function useAssignApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, memberId }: { id: string; memberId: string | null }) => applicationService.assign(id, memberId),
    onSuccess: (app) => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success(app.assignedMember ? `Assigned to ${app.assignedMember.fullName}` : 'Member removed');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't assign the member.")),
  });
}

export function useApplicationComments(id: string | null) {
  return useQuery({
    queryKey: ['application-comments', id],
    queryFn: () => applicationService.comments(id!),
    enabled: !!id,
  });
}

export function useAddApplicationComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => applicationService.addComment(id, body),
    onSuccess: (_r, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ['application-comments', id] });
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't post your comment.")),
  });
}
