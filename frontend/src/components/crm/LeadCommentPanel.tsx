// LeadCommentPanel — a lead's comment thread (spec §7.7). Anyone who can see
// the lead can comment, the owner included.

import { CommentSheet } from '@/components/comments/CommentSheet';
import { useAddLeadComment, useLeadComments } from '@/hooks/useLeads';
import type { Lead } from '@/types/lead';

export function LeadCommentPanel({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const { data: comments = [], isLoading } = useLeadComments(lead?.id ?? null);
  const { mutate: addComment, isPending } = useAddLeadComment();
  return (
    <CommentSheet
      open={!!lead}
      subject={lead?.customerName ?? ''}
      comments={comments}
      isLoading={isLoading}
      canComment={lead?.permissions.canComment ?? false}
      isSending={isPending}
      onSend={(body, done) => lead && addComment({ leadId: lead.id, body }, { onSuccess: done })}
      onClose={onClose}
    />
  );
}
