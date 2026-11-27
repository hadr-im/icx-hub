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

export function useDepartmentLeads(code: string, filters: LeadFilters, page: number, enabled = true) {
  return useQuery({
    queryKey: ['leads', 'department', code, filters, page],
    queryFn: () => leadService.listDepartment(code, filters, page),
    enabled,
    // Keep the old page on screen while the next loads — but never another
    // member's leads under this member's name.
    placeholderData: (prev, prevQuery) =>
      prevQuery?.queryKey[3] && (prevQuery.queryKey[3] as LeadFilters).ownerId === filters.ownerId ? prev : undefined,
  });
}

// One number for the header: how many leads wait — the department's, or one member's.
/*
  Leads waiting for validation, and how many need validation at all (waiting
  + validated; a VP's own leads are in neither), for the Waiting card's bar.
*/
export function useWaitingCount(code: string | null, ownerId?: string | null) {
  return useQuery({
    queryKey: ['leads', 'department', code, 'waiting', ownerId ?? 'all'],
    queryFn: async () => {
      const owner = ownerId ? { ownerId } : {};
      const [waiting, validated] = await Promise.all([
        leadService.listDepartment(code!, { validated: 'false', ...owner }, 1).then((p) => p.total),
        leadService.listDepartment(code!, { validated: 'true', ...owner }, 1).then((p) => p.total),
      ]);
      return { waiting, total: waiting + validated };
    },
    enabled: !!code,
  });
}

export function useLeadOwners(code: string | null) {
  return useQuery({
    queryKey: ['lead-owners', code],
    queryFn: () => leadService.listOwners(code!),
    enabled: !!code,
  });
}

export function useReassignLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, toOwnerId, allOfOwner }: { id: string; toOwnerId: string; allOfOwner: boolean }) =>
      leadService.reassign(id, toOwnerId, allOfOwner),
    onSuccess: ({ moved, lead }) => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      void queryClient.invalidateQueries({ queryKey: ['lead-owners'] });
      toast.success(moved > 1 ? `${moved} leads moved to ${lead.owner.fullName}` : `Lead moved to ${lead.owner.fullName}`);
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't reassign the lead.")),
  });
}

// The leads ticked in a leaver's Team CRM, to one person.
export function useReassignLeads() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leadIds, toOwnerId }: { leadIds: string[]; toOwnerId: string }) =>
      leadService.reassignMany(leadIds, toOwnerId),
    onSuccess: ({ moved, toOwnerName }) => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      void queryClient.invalidateQueries({ queryKey: ['lead-owners'] });
      toast.success(`${moved} lead${moved === 1 ? '' : 's'} moved to ${toOwnerName}`);
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't reassign the leads.")),
  });
}

export function useDeleteLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => leadService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead deleted. Its phones and emails are free to use again.');
    },
    onError: (err) => toast.error(apiMessage(err, "We couldn't delete the lead.")),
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
