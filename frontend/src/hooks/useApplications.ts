import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { applicationService } from '@/services/applicationService';
import { apiMessage } from '@/services/leadService';
import type {
  Application,
  ApplicationFilters,
  ApplicationPage,
  ApplicationTracking,
  ManualApplicantPayload,
} from '@/types/application';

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

export function useMyApplicants(code: string | null, filters: ApplicationFilters, page: number) {
  return useQuery({
    queryKey: ['applications', 'mine', code, filters, page],
    queryFn: () => applicationService.mine(code!, filters, page),
    enabled: !!code,
    placeholderData: keepPreviousData,
  });
}

/*
  A tick or a note on an assigned applicant. Optimistic, so the box stays
  ticked while the request is in flight; rolled back with the API's reason.
*/
export function useUpdateTracking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Partial<ApplicationTracking> }) =>
      applicationService.updateTracking(id, changes),
    onMutate: async ({ id, changes }) => {
      await queryClient.cancelQueries({ queryKey: ['applications'] });
      const previous = queryClient.getQueriesData<ApplicationPage>({ queryKey: ['applications'] });
      queryClient.setQueriesData<ApplicationPage>({ queryKey: ['applications'] }, (old) =>
        old?.data
          ? {
              ...old,
              data: old.data.map((a: Application) =>
                a.id === id ? { ...a, tracking: { ...a.tracking, ...changes } } : a,
              ),
            }
          : old,
      );
      return { previous };
    },
    onError: (err, _v, ctx) => {
      ctx?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(apiMessage(err, "We couldn't save that."));
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['applications'] }),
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

// ─── Manual applicants (offline process) ───────────────────────────────────

export function useManualApplicants(code: string | null, filters: ApplicationFilters, page: number, linked: boolean) {
  return useQuery({
    queryKey: ['applications', 'manual', code, linked, filters, page],
    queryFn: () => applicationService.manual(code!, filters, page, linked),
    enabled: !!code,
    placeholderData: keepPreviousData,
  });
}

export function useSaveManual(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: ManualApplicantPayload }) =>
      id ? applicationService.updateManual(id, payload) : applicationService.createManual(code, payload),
    onSuccess: (_a, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success(id ? 'Manual applicant saved' : 'Manual applicant added');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't save the manual applicant.")),
  });
}

export function useDeleteManual() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => applicationService.deleteManual(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Manual applicant deleted');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't delete it.")),
  });
}

export function useLinkable(code: string | null, search: string) {
  return useQuery({
    queryKey: ['link-candidates', 'linkable', code, search],
    queryFn: () => applicationService.linkable(code!, search),
    enabled: !!code,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

/*
  Starts loading the Link dialog's first list when a page that has the
  button opens, so the dialog usually opens with the names already there.
*/
export function usePrefetchLinkable(code: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!code) return;
    void queryClient.prefetchQuery({
      queryKey: ['link-candidates', 'linkable', code, ''],
      queryFn: () => applicationService.linkable(code, ''),
      staleTime: 60_000,
    });
  }, [code, queryClient]);
}

export function useLinkCandidates(id: string | null) {
  return useQuery({
    queryKey: ['link-candidates', id],
    queryFn: () => applicationService.linkCandidates(id!),
    enabled: !!id,
  });
}

export function useLinkManual() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, manualId }: { id: string; manualId: string }) => applicationService.link(id, manualId),
    onSuccess: (a) => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['link-candidates'] });
      toast.success(`Linked: ${a.linkedManual?.fullName}'s tracking is now on ${a.fullName}`);
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't link them.")),
  });
}

export function useUnlinkManual() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => applicationService.unlink(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['link-candidates'] });
      toast.success('Unlinked: both are back as they were');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't unlink them.")),
  });
}
