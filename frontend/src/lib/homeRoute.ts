/*
  Where someone lands after signing in, and where a page they cannot open
  sends them back to.

  It differs by who they are, because not everyone keeps a CRM (spec §6):

    IGV / IGT member, TL, VP   their own CRM
    BD                         the IGV CRM, the first of the two it reviews
    LCP, Admin                 the CRM of whichever department they are viewing,
                               or BD's dashboard when that department is BD
*/

import type { AuthUser } from '@/types/auth';
import { canSwitchDepartment } from '@/types/auth';
import { codeFromDepartmentId } from './departmentBrand';

export function homeRoute(user: AuthUser | null | undefined): string {
  if (!user) return '/login';
  const dept = codeFromDepartmentId(user.departmentId);

  if (canSwitchDepartment(user.role)) {
    if (dept === 'BD') return '/bd/dashboard';
    return `/crm/${(dept ?? 'IGV').toLowerCase()}`;
  }
  if (dept === 'BD') return '/crm/igv';
  return '/crm';
}
