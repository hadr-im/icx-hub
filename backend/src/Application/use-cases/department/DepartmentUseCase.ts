import { IAuthRepository } from '../../../Domain/abstracts/IAuthRepository';
import { UserRole, canSwitchDepartment } from '../../../Domain/enums/UserRole';
import { DepartmentCode, CRM_DEPARTMENTS } from '../../../Domain/enums/Department';
import { UserMapper, UserResponse } from '../../mappers/UserMapper';
import { AppError } from '../../errors/AppError';

export interface DepartmentCaller {
  id: string;
  role: UserRole;
  departmentId: string | null;
}

/*
  Who is in a department, for the pickers that choose a person — filtering a
  CRM by member, choosing whose dashboard to open, reassigning a lead.

  Who may ask, about which department:

    LCP, Admin    any department; they oversee the LC
    BD            IGV and IGT as well as BD itself, because BD reviews and
                  validates both CRMs and has to be able to tell their
                  members apart (spec §6)
    everyone else their own department only
*/
export class DepartmentUseCase {
  constructor(private readonly repo: IAuthRepository) {}

  async getMembers(caller: DepartmentCaller, departmentId: string): Promise<UserResponse[]> {
    const target = await this.repo.findDepartmentCode(departmentId);
    if (!target) throw new AppError('That department does not exist', 404);

    if (!(await this.canSee(caller, departmentId, target))) {
      throw new AppError('You can only view members of your own department', 403);
    }

    const members = await this.repo.findActiveDepartmentMembers(departmentId);
    return members.map((m) => UserMapper.toResponse(m));
  }

  private async canSee(
    caller: DepartmentCaller,
    departmentId: string,
    target: DepartmentCode,
  ): Promise<boolean> {
    if (canSwitchDepartment(caller.role)) return true;
    if (caller.departmentId === departmentId) return true;

    if (!caller.departmentId) return false;
    const own = await this.repo.findDepartmentCode(caller.departmentId);
    return own === DepartmentCode.BD && CRM_DEPARTMENTS.includes(target);
  }
}
