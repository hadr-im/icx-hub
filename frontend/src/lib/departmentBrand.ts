/*
  How each department is named, coloured and pictured (spec §3).

  IGV runs one product and wears it: the GV artwork and the GV red. IGT runs
  two and takes the GTa artwork and teal as its own, with GTa and GTe keeping
  their separate colours wherever the product itself is shown. BD runs no
  product, so it has no artwork and a colour no product uses: purple, so it
  can never be mistaken for one of the programmes.
*/

import gvSignup from '@/assets/GV-SIGNUP.png';
import gtaSignup from '@/assets/GTA-SIGNUP.png';
import gvHome from '@/assets/GV-HOME.png';
import gtaHome from '@/assets/GTA-HOME.png';
import type { ProductCode } from './productBrand';

export type DepartmentCode = 'IGV' | 'IGT' | 'BD';

export interface DepartmentBrand {
  code: DepartmentCode;
  // Short form used everywhere in the UI
  label: string;
  // Long form, for headings and the sign-up form
  fullName: string;
  // A CSS colour value
  color: string;
  // Compact mark; null for BD, which has no product artwork
  logo: string | null;
  // Wider lockup for the sidebar; null for BD
  homeLogo: string | null;
  // The products this department's CRM deals in
  products: readonly ProductCode[];
  // Whether it keeps a CRM of its own (IGV, IGT) or reviews others' (BD)
  hasCrm: boolean;
}

export const DEPARTMENT_BRAND: Record<DepartmentCode, DepartmentBrand> = {
  IGV: {
    code: 'IGV',
    label: 'IGV',
    fullName: 'Incoming Global Volunteer',
    color: 'var(--gv)',
    logo: gvSignup,
    homeLogo: gvHome,
    products: ['GV'],
    hasCrm: true,
  },
  IGT: {
    code: 'IGT',
    label: 'IGT',
    fullName: 'Incoming Global Talent & Teaching',
    color: 'var(--gta)',
    logo: gtaSignup,
    homeLogo: gtaHome,
    products: ['GTA', 'GTE'],
    hasCrm: true,
  },
  BD: {
    code: 'BD',
    label: 'BD',
    fullName: 'Business Development',
    color: 'var(--bd)',
    logo: null,
    homeLogo: null,
    products: [],
    hasCrm: false,
  },
};

export const DEPARTMENT_ORDER: readonly DepartmentCode[] = ['IGV', 'IGT', 'BD'];

export function departmentBrand(code: string | null | undefined): DepartmentBrand | null {
  return code && code in DEPARTMENT_BRAND ? DEPARTMENT_BRAND[code as DepartmentCode] : null;
}

/*
  Department ids are seeded as 'dpt-igv' / 'dpt-igt' / 'dpt-bd', so the code
  is the suffix. A lookup rather than a slice, so an unexpected id returns
  null instead of a bogus code.
*/
export function codeFromDepartmentId(departmentId: string | null | undefined): DepartmentCode | null {
  if (!departmentId) return null;
  const code = departmentId.replace(/^dpt-/, '').toUpperCase();
  return code in DEPARTMENT_BRAND ? (code as DepartmentCode) : null;
}

export function brandForDepartment(departmentId: string | null | undefined): DepartmentBrand | null {
  return departmentBrand(codeFromDepartmentId(departmentId));
}
