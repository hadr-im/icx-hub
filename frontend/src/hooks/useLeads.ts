// React Query hooks for the CRM. Every lead query lives under ['leads'], so
// one invalidation refreshes My CRM and, later, the department views.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiMessage, leadService } from '@/services/leadService';
import type { CreateLeadPayload, Lead, LeadFilters, LeadPage, UpdateLeadPayload } from '@/types/lead';

export function useMyLeads(filters: LeadFilters, page: number) {
  return useQuery({
    queryKey: ['leads', 'mine', filters, page],
    queryFn: () => leadService.listMine(filters, page),
    placeholderData: keepPreviousData,
  });
}

// Puts the server's copy of a lead into every cached page that holds it.
function replaceInCache(queryClient: ReturnType<typeof useQueryClient>, lead: Lead) {
  queryClient.setQueriesData<LeadPage>({ queryKey: ['leads'] }, (old) =>
    old?.data ? { ...old, data: old.data.map((l) => (l.id === lead.id ? lead : l)) } : old,
  );
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLeadPayload) => leadService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead added. It unlocks once it is validated.');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't add the lead. Please try again.")),
  });
}

export function useDuplicateCheck() {
  return useMutation({ mutationFn: leadService.checkDuplicates });
}

/*
  Inline edits. Optimistic, so a ticked box stays ticked while the request is
  in flight, and rolled back with the API's own reason when it is refused —
  "a cold call can't be undone" says more than "couldn't save".
*/
export function useUpdateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateLeadPayload }) =>
      leadService.update(id, payload),

    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['leads'] });
      const previous = queryClient.getQueriesData<LeadPage>({ queryKey: ['leads'] });
      queryClient.setQueriesData<LeadPage>({ queryKey: ['leads'] }, (old) =>
        old?.data
          ? { ...old, data: old.data.map((l) => (l.id === id ? ({ ...l, ...payload } as Lead) : l)) }
          : old,
      );
      return { previous };
    },
    onSuccess: (lead) => replaceInCache(queryClient, lead),
    onError: (err, _vars, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(apiMessage(err, "We couldn't save that change. Please try again."));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSetValidation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, validated }: { id: string; validated: boolean }) =>
      leadService.setValidation(id, validated),
    onSuccess: (lead) => {
      replaceInCache(queryClient, lead);
      toast.success(lead.validated ? 'Lead validated' : 'Validation removed — tracking is locked again');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't change the validation.")),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['leads'] }),
  });
}

export function useLeadComments(leadId: string | null) {
  return useQuery({
    queryKey: ['lead-comments', leadId],
    queryFn: () => leadService.listComments(leadId!),
    enabled: !!leadId,
  });
}

export function useAddLeadComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leadId, body }: { leadId: string; body: string }) => leadService.addComment(leadId, body),
    onSuccess: (_c, { leadId }) => {
      void queryClient.invalidateQueries({ queryKey: ['lead-comments', leadId] });
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't post your comment.")),
  });
}
