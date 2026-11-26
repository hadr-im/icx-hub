import { DashboardApplicationRow, DashboardLeadRow } from '../services/DashboardMath';

export interface DashboardScope {
  departmentIds: string[];
  ownerId?: string;
}

/*
  The rows the dashboards count from. Every lead in scope, whatever the
  period: a period narrows by the date of each event (DashboardMath), not by
  when the lead was created, so the filtering happens after loading.
*/
export interface IDashboardRepository {
  findLeadRows(scope: DashboardScope): Promise<DashboardLeadRow[]>;
  findApplicationRows(departmentIds: string[]): Promise<DashboardApplicationRow[]>;
}
