// How comments show on the applicant and lead tables: a yellow corner on the
// name with the count, and a "Comments (n)" link that opens the thread.

/*
  A yellow triangle in the top-left corner of the name cell, holding the
  number of comments — the spreadsheet's "this cell has notes" mark. It is
  placed against the nearest positioned ancestor, which for the frozen name
  column is the cell itself, so it sits flush in the cell's corner.
*/
export function CommentCorner({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span
      className="pointer-events-none absolute left-0 top-0 h-6 w-6 bg-amber-300 text-[10px] font-bold leading-none text-amber-950"
      style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      aria-label={`${count} comment${count === 1 ? '' : 's'}`}
    >
      {/* Centred on the triangle's centroid, a third of the way along each edge (8px of 24). */}
      <span className="absolute left-0 -top-px flex h-4 w-4 items-center justify-center">{count > 9 ? '9+' : count}</span>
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
