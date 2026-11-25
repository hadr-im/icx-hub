// Per-product brand assets: the artwork and colour of an exchange product.
// Keyed by the product code ('GV' | 'GTA' | 'GTE').
//
// Products are not departments in ICX Hub: IGT runs two of them and BD runs
// none. Departments have their own branding in ./departmentBrand.ts; this is
// for the product itself, e.g. the Product column of the IGT CRM.

import gvSignup from '@/assets/GV-SIGNUP.png';
import gtaSignup from '@/assets/GTA-SIGNUP.png';
import gteSignup from '@/assets/GTE-SIGNUP.png';
import gvHome from '@/assets/GV-HOME.png';
import gtaHome from '@/assets/GTA-HOME.png';
import gteHome from '@/assets/GTE-HOME.png';

export type ProductCode = 'GV' | 'GTA' | 'GTE';

export interface ProductBrand {
  // Compact mark, used in dropdowns and lists
  logo: string;
  // Wider lockup
  homeLogo: string;
  // A CSS colour value, ready to drop into a style prop
  color: string;
  label: string;
  // How the product is written in the CRM: GTa, GTe
  short: string;
}

export const PRODUCT_BRAND: Record<ProductCode, ProductBrand> = {
  GV: { logo: gvSignup, homeLogo: gvHome, color: 'var(--gv)', label: 'Global Volunteer', short: 'GV' },
  GTA: { logo: gtaSignup, homeLogo: gtaHome, color: 'var(--gta)', label: 'Global Talent', short: 'GTa' },
  GTE: { logo: gteSignup, homeLogo: gteHome, color: 'var(--gte)', label: 'Global Teacher', short: 'GTe' },
};

// Falls back to null so an unknown product renders as plain text, never a crash.
export function productBrand(product: string | undefined | null): ProductBrand | null {
  return product && product in PRODUCT_BRAND ? PRODUCT_BRAND[product as ProductCode] : null;
}
