/*
  The CRM grid's frame for any wide table: grouped header bands, leading
  columns frozen on the left, the same row height, hover and empty state.
  Columns are TanStack definitions; `meta.sticky` freezes one (only leading
  columns should be frozen) and `meta.minWidth` sets its width.
*/

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { BAND_CLASS, bandStyle, TABLE_CONTAINER_CLASS, type BandTone } from '@/components/ui/data-table';

export interface BandGroup {
  label: string;
  tone: BandTone;
  columnIds: string[];
}

interface BandedTableProps<T> {
  rows: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  groups: BandGroup[];
  isLoading: boolean;
  emptyMessage: string;
  getRowId: (row: T) => string;
}

const width = (c: { columnDef: { meta?: { minWidth?: number } } }) => c.columnDef.meta?.minWidth ?? 90;

export function BandedTable<T>({ rows, columns, groups, isLoading, emptyMessage, getRowId }: BandedTableProps<T>) {
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), getRowId });
  const leaves = table.getAllLeafColumns();

  // Frozen columns sit at the summed width of the frozen columns before them.
  const offsets: Record<string, number> = {};
  let left = 0;
  for (const c of leaves) {
    if (c.columnDef.meta?.sticky !== 'left') break;
    offsets[c.id] = left;
    left += width(c);
  }

  const ids = leaves.map((c) => c.id);
  const bands = groups
    .map((g) => ({ ...g, span: g.columnIds.filter((id) => ids.includes(id)).length }))
    .filter((g) => g.span > 0);

  return (
    <Table className="w-max min-w-full table-fixed border-separate border-spacing-0" containerClassName={TABLE_CONTAINER_CLASS}>
      <TableHeader className="sticky top-0 z-40 bg-card">
        <TableRow className="border-b-0">
          {bands.map((g) => {
            const first = g.columnIds.find((id) => ids.includes(id))!;
            const frozen = offsets[first] !== undefined;
            return (
              <TableHead
                key={g.label}
                colSpan={g.span}
                className={`${BAND_CLASS} border-l border-black/5`}
                style={{ ...bandStyle(g.tone), ...(frozen ? { position: 'sticky', left: offsets[first], zIndex: 30 } : {}) }}
              >
                {g.label}
              </TableHead>
            );
          })}
        </TableRow>
        {table.getHeaderGroups().map((hg) => (
          <TableRow key={hg.id} className="bg-muted">
            {hg.headers.map((h) => {
              const frozen = offsets[h.id] !== undefined;
              return (
                <TableHead
                  key={h.id}
                  style={{
                    minWidth: width(h.column),
                    width: width(h.column),
                    ...(frozen ? { position: 'sticky', left: offsets[h.id], zIndex: 20 } : {}),
                  }}
                  className="whitespace-nowrap text-center align-middle text-[11px] font-semibold uppercase tracking-wide text-muted-foreground border-r border-b border-border last:border-r-0 bg-muted"
                >
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>

      <TableBody>
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <TableRow key={`skel-${i}`}>
              {leaves.map((c) => (
                <TableCell key={c.id} className="border-r border-border last:border-r-0 py-2">
                  <Skeleton className="h-4 w-full rounded" />
                </TableCell>
              ))}
            </TableRow>
          ))}

        {!isLoading &&
          table.getRowModel().rows.map((row) => (
            <TableRow key={row.id} className="hover:bg-muted/60 transition-colors group">
              {row.getVisibleCells().map((cell) => {
                const frozen = offsets[cell.column.id] !== undefined;
                return (
                  <TableCell
                    key={cell.id}
                    style={{
                      minWidth: width(cell.column),
                      width: width(cell.column),
                      ...(frozen ? { position: 'sticky', left: offsets[cell.column.id], zIndex: 10 } : {}),
                    }}
                    className={`border-r last:border-r-0 py-2 text-center align-middle ${
                      frozen
                        ? 'bg-card group-hover:bg-[color-mix(in_srgb,var(--muted)_60%,var(--card))] transition-colors shadow-[1px_0_0_0_var(--border)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-center w-full h-full">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </div>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}

        {!isLoading && rows.length === 0 && (
          <TableRow className="hover:bg-transparent border-b-0">
            <TableCell colSpan={leaves.length} className="h-40 text-muted-foreground text-sm">
              <div className="sticky left-1/2 w-max -translate-x-1/2">{emptyMessage}</div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
