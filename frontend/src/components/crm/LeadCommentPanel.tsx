// LeadCommentPanel — the comment thread of one lead, in a side sheet (spec §7.7).
// The outgoing app's panel, unchanged in look. Anyone who can see the lead
// can comment, the owner included.

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, MessageSquare } from 'lucide-react';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useAddLeadComment, useLeadComments } from '@/hooks/useLeads';
import type { Lead } from '@/types/lead';

interface LeadCommentPanelProps {
  lead: Lead | null; // null = closed
  onClose: () => void;
}

export function LeadCommentPanel({ lead, onClose }: LeadCommentPanelProps) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: comments = [], isLoading } = useLeadComments(lead?.id ?? null);
  const { mutate: addComment, isPending: isSending } = useAddLeadComment();
  const canComment = lead?.permissions.canComment ?? false;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments.length]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !lead) return;
    addComment({ leadId: lead.id, body }, { onSuccess: () => setDraft('') });
  }

  return (
    <Sheet open={!!lead} onOpenChange={(open) => { if (!open) { setDraft(''); onClose(); } }}>
      <SheetContent className="flex flex-col w-full sm:max-w-md gap-0 p-0">
        <SheetHeader className="px-5 pt-5 pb-3 border-b shrink-0">
          <SheetTitle className="text-base font-semibold flex items-center gap-2">
            <MessageSquare size={16} className="text-muted-foreground" />
            Comments
          </SheetTitle>
          {lead && (
            <SheetDescription className="text-xs text-muted-foreground truncate">
              {lead.customerName}
            </SheetDescription>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 min-h-0">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && comments.length === 0 && (
            <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
              <MessageSquare size={28} className="text-muted-foreground/30" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">No comments yet.</p>
              {canComment && <p className="text-xs text-muted-foreground">Be the first to leave a note.</p>}
            </div>
          )}

          {!isLoading &&
            comments.map((c) => (
              <div key={c.id} className="border-b pb-3 last:border-b-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <UserAvatar
                    fullName={c.author.fullName}
                    avatarUrl={c.author.avatarUrl}
                    className="h-6 w-6 shrink-0 text-[9px]"
                  />
                  <span className="text-xs font-semibold text-foreground truncate flex-1">{c.author.fullName}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-break-word pl-8">{c.body}</p>
              </div>
            ))}

          <div ref={bottomRef} />
        </div>

        {canComment && (
          <form onSubmit={handleSubmit} className="shrink-0 border-t px-5 py-3">
            <div className="flex items-stretch rounded-lg border bg-background focus-within:ring-1 focus-within:ring-ring">
              <textarea
                className="flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none min-h-10 max-h-28"
                placeholder="Add a comment…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={1}
                disabled={isSending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e as unknown as React.FormEvent);
                  }
                }}
              />
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                aria-label="Send comment"
                className="shrink-0 border-l px-3 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-r-lg disabled:opacity-40 disabled:pointer-events-none"
              >
                {isSending ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              </button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
