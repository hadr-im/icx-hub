/*
  Shared chart tokens.

  Charts pulled colours from every corner of Tailwind before this — approval
  amber, realised and completed both drawn from the green family, hover set
  to Recharts' default dark grey. These constants keep every chart on the app
  palette and make sure things named "approved" / "completed" / "GV" always
  come out the same colour.
*/

export const CHART_COLORS = {
  blue: 'var(--chart-blue)',
  amber: 'var(--chart-amber)',
  emerald: 'var(--chart-emerald)',
  teal: 'var(--chart-teal)',
  violet: 'var(--chart-violet)',
  rose: 'var(--chart-rose)',
  gv: 'var(--gv)',
  gta: 'var(--gta)',
  gte: 'var(--gte)',
  muted: 'var(--color-muted-foreground)',
} as const;

/*
  One colour per lead status and per closing status, shared by the funnel,
  the breakdown rings and the summary tiles. They follow the CRM's pastel
  pills (lib/leadOptions), so "Signed" is the same green in the table and in
  the chart: neutral for a stranger, blue once contacted, violet when
  interested, green when signed, rose for a no, amber for "next sales peak".
*/
export const STATUS_COLOR: Record<string, string> = {
  LEADS: CHART_COLORS.muted,
  STRANGER: CHART_COLORS.muted,
  CONTACTED: CHART_COLORS.blue,
  INTERESTED: CHART_COLORS.violet,
  SIGNED: CHART_COLORS.emerald,
  REJECTED: CHART_COLORS.rose,
  NEXT_SALES_PEAK: CHART_COLORS.amber,
};

export const CLOSING_COLOR: Record<string, string> = {
  CLOSED_WON: CHART_COLORS.emerald,
  CLOSED_LOST: CHART_COLORS.rose,
  CLOSING_WITHOUT_CONTINUING: CHART_COLORS.muted,
};

// Product colours match the brand tokens 1:1.
export const PRODUCT_COLOR: Record<string, string> = {
  GV: CHART_COLORS.gv,
  GTA: CHART_COLORS.gta,
  GTE: CHART_COLORS.gte,
};

// Recharts tooltip styling — soft blue tint, matches the row hover elsewhere.
export const TOOLTIP_STYLE: React.CSSProperties = {
  fontSize: 12,
  borderRadius: 8,
  border: '1px solid var(--color-border)',
  background: 'var(--color-card)',
  color: 'var(--color-foreground)',
  boxShadow: '0 4px 12px -4px rgba(0,0,0,0.10)',
};

// Highlight used by Bar/Area hover and the axis cursor, so tables and charts
// share the same soft interaction feel.
export const CHART_HOVER_FILL = 'var(--chart-hover)';

// The band behind a hovered bar: the hover fill, no border, softly rounded.
export const BAR_CURSOR = { fill: CHART_HOVER_FILL, stroke: 'none', radius: 6 };
