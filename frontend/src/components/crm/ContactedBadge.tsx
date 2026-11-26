/*
  "Leads contacted 3/12" with a bar under it, at the top right of a CRM, as
  in the EPs Tracking Tool. Counted on the server across the whole filtered
  list, not just the rows on screen.
*/
export function ContactedBadge({ contacted, total }: { contacted: number; total: number }) {
  const pct = total > 0 ? (contacted / total) * 100 : 0;
  return (
    <div className="flex min-w-46 flex-col gap-1.5 rounded-lg border bg-card px-3.5 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Leads contacted</span>
        <span className="text-xs font-bold tabular-nums">
          {contacted}
          <span className="font-medium text-muted-foreground">/{total}</span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-aiesec-blue transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
