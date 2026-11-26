// The comment thread of one applicant or approved EP, in the side sheet.

import { CommentSheet } from '@/components/comments/CommentSheet';
import { useAddApplicationComment, useApplicationComments } from '@/hooks/useApplications';
import type { Application } from '@/types/application';

export function ApplicationComments({ app, onClose }: { app: Application | null; onClose: () => void }) {
  const { data: comments = [], isLoading } = useApplicationComments(app?.id ?? null);
  const { mutate: addComment, isPending } = useAddApplicationComment();
  return (
    <CommentSheet
      open={!!app}
      subject={app?.fullName ?? ''}
      comments={comments}
      isLoading={isLoading}
      canComment
      isSending={isPending}
      onSend={(body, done) => app && addComment({ id: app.id, body }, { onSuccess: done })}
      onClose={onClose}
    />
  );
}
