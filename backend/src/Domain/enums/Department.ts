/*
  Departments and the products each one handles (spec §3).

  IGV runs one product; IGT runs two, which is why the IGT CRM carries a
  Product column and the IGV one does not. BD runs none: it owns no CRM and
  exists to validate the other two.
*/
export enum DepartmentCode {
  IGV = 'IGV',
  IGT = 'IGT',
  BD = 'BD',
}

export enum Product {
  GV = 'GV',
  GTA = 'GTA',
  GTE = 'GTE',
}

export const DEPARTMENT_PRODUCTS: Record<DepartmentCode, readonly Product[]> = {
  [DepartmentCode.IGV]: [Product.GV],
  [DepartmentCode.IGT]: [Product.GTA, Product.GTE],
  [DepartmentCode.BD]: [],
};

/** Departments that own a CRM of their own. */
export const CRM_DEPARTMENTS: readonly DepartmentCode[] = [DepartmentCode.IGV, DepartmentCode.IGT];

/*
  Departments whose people keep a personal sales CRM (My CRM, My Dashboard).
  BD too, though BD has no department CRM, applicants or validation queue:
  CRM_DEPARTMENTS still governs those.
*/
export const SALES_DEPARTMENTS: readonly DepartmentCode[] = [DepartmentCode.IGV, DepartmentCode.IGT, DepartmentCode.BD];

/** Display names, seeded into the Department table. */
export const DEPARTMENT_NAMES: Record<DepartmentCode, string> = {
  [DepartmentCode.IGV]: 'Incoming Global Volunteer',
  [DepartmentCode.IGT]: 'Incoming Global Talent & Teaching',
  [DepartmentCode.BD]: 'Business Development',
};
