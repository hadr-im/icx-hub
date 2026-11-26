/*
  Who the "Viewing member" dropdowns offer (Team CRM, Team Dashboard):

    LCP, Admin   the VP, the team leaders and the members
    VP, TL       the team leaders and the members

  The viewer is left out — their own figures are My CRM / My Dashboard — and
  anyone who has left but still owns leads comes last, tagged, so their work
  can still be found.
*/

import { useAuth } from './useAuth';
import { useDepartmentMembers } from './useDepartmentMembers';
import { useLeadOwners } from './useLeads';
import { canSwitchDepartment } from '@/types/auth';
import type { PickerMember } from '@/components/team/MemberPicker';

const POSITION: Record<string, string> = { VP: 'VP', TEAM_LEADER: 'TL', MEMBER: 'Member' };
const ORDER: Record<string, number> = { VP: 0, TEAM_LEADER: 1, MEMBER: 2 };

export function useTeamPickerMembers(code: string | null) {
  const { user } = useAuth();
  const lower = code?.toLowerCase() ?? null;
  const { data: active = [], isLoading } = useDepartmentMembers(lower ? `dpt-${lower}` : null);
  const { data: owners = [] } = useLeadOwners(lower);

  const roles = canSwitchDepartment(user?.role) ? ['VP', 'TEAM_LEADER', 'MEMBER'] : ['TEAM_LEADER', 'MEMBER'];
  const members: PickerMember[] = [
    ...active
      .filter((m) => roles.includes(m.role) && m.id !== user?.id)
      .sort((a, b) => (ORDER[a.role] ?? 9) - (ORDER[b.role] ?? 9) || a.fullName.localeCompare(b.fullName))
      .map((m) => ({ id: m.id, fullName: m.fullName, position: POSITION[m.role] ?? m.role })),
    ...owners.filter((o) => o.isDisabled).map((o) => ({ id: o.id, fullName: o.fullName, position: '', left: true })),
  ];

  return { members, owners, isLoading };
}
