// How comments show on the applicant tables: a yellow corner on the name with
// the count, and a "Comments (n)" link that opens the thread.

/*
  A yellow triangle in the top-left corner of the name cell, holding the
  number of comments — the spreadsheet's "this cell has notes" mark. Sits in
  the cell's corner: the wrapper it is placed in must be `relative`.
*/
export function CommentCorner({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span
      className="pointer-events-none absolute -left-2 -top-2 h-7 w-7 bg-amber-400 text-[10px] font-bold leading-none text-amber-950"
      style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      aria-label={`${count} comment${count === 1 ? '' : 's'}`}
    >
      <span className="absolute left-[3px] top-[3px]">{count > 9 ? '9+' : count}</span>
    </span>
  );
}

export function CommentsLink({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-xs font-semibold underline text-foreground hover:text-aiesec-blue transition-colors"
    >
      Comments{count > 0 ? ` (${count})` : ''}
    </button>
  );
}
