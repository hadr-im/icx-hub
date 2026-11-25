/*
  The colour that stands for a department, wherever one is named.

  Derived from the department branding so there is one source for it. Colour
  follows the entity, never its rank or its position in a list: a department
  keeps its hue whether it is top or bottom, and whether three are on screen
  or one.

  The LC is not a department and takes the brand blue, which no department
  uses — so "everything" never reads as one of the three.
*/

import { departmentBrand } from './departmentBrand';

export const LC_COLOR = 'var(--chart-blue)';

export function departmentColor(code: string | null | undefined): string {
  return departmentBrand(code?.toUpperCase())?.color ?? LC_COLOR;
}

/*
  A translucent version of the same hue, for a badge fill or a card tint.
  Mixed in oklab so it stays the same hue rather than drifting toward grey
  the way an sRGB blend does.
*/
export function departmentTint(code: string | null | undefined, percent: number): string {
  return `color-mix(in oklab, ${departmentColor(code)} ${percent}%, transparent)`;
}
