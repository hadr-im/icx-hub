import { isVpLevel, canSwitchDepartment, isAdmin, roleLabel } from '@/types/auth';
import {
  departmentBrand,
  codeFromDepartmentId,
  type DepartmentCode,
} from '@/lib/departmentBrand';
import { useDepartments } from '@/hooks/useSignupOptions';
import { useSwitchDepartment } from '@/hooks/useSwitchDepartment';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  BarChart2,
  Users,
  Users2,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  UserCheck,
  UserCog,
  PieChart,
  Inbox,
  BadgeCheck,
  ClipboardList,
  UserRoundPlus,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { cn } from '@/lib/utils';

// Compact codes for the sidebar, where there is no room for the full title.
function roleCode(role: string | undefined, department: DepartmentCode | null): string {
  if (role === 'TEAM_LEADER') return department === 'BD' ? 'MGR' : 'TL';
  return (
    { MEMBER: 'TM', VP: 'VP', LCP: 'LCP', ADMIN: 'ADMIN' } as Record<string, string>
  )[role ?? ''] ?? '';
}

interface NavEntry {
  to: string;
  icon: React.ElementType;
  label: string;
}

/*
  The menu for a role in a department (spec §9).

  CRM routes carry the department in the path (/crm/igv, /crm/igt), so the
  same page serves a VP reading their own department, a BD manager reviewing
  either one, and the LCP looking at whichever is selected. The server
  decides what each of them may do there; the menu only decides what is
  offered.
*/
function personalNav(withApplicants: boolean): NavEntry[] {
  return [
    { to: '/crm', icon: LayoutGrid, label: 'My CRM' },
    // The applicants assigned to you, to track (spec §11).
    // IGV and IGT only: BD has no applicants.
    ...(withApplicants ? [{ to: '/my-applicants', icon: ClipboardList, label: 'My Applicants' }] : []),
    { to: '/dashboard', icon: BarChart2, label: 'My Dashboard' },
  ];
}

function departmentNav(role: string | undefined, dept: DepartmentCode | null): NavEntry[] {
  // BD reviews both CRMs (spec §6). The LCP and Admin also open BD's Team CRM:
  // its VP and managers each keep a sales CRM.
  if (dept === 'BD') {
    return [
      ...(canSwitchDepartment(role as never)
        ? [
            { to: '/crm/bd', icon: Users, label: 'Team CRM' },
            { to: '/team/dashboard', icon: Users2, label: 'Team Dashboard' },
          ]
        : []),
      { to: '/crm/igv', icon: Users, label: 'IGV CRM' },
      { to: '/crm/igt', icon: Users, label: 'IGT CRM' },
      { to: '/bd/dashboard', icon: PieChart, label: 'Global Dashboard' },
    ];
  }
  if (!dept) return [];
  const items: NavEntry[] = [
    { to: `/crm/${dept.toLowerCase()}`, icon: Users, label: 'Team CRM' },
    { to: '/team/dashboard', icon: Users2, label: 'Team Dashboard' },
  ];
  if (isVpLevel(role as never)) {
    items.push({ to: '/global-dashboard', icon: LayoutDashboard, label: 'Global Dashboard' });
  }
  return items;
}

// Account management: a department's own VP only (spec §5, §9).
const VP_NAV: NavEntry[] = [
  { to: '/approvals', icon: UserCheck, label: 'Requests' },
  { to: '/members', icon: UserCog, label: 'Members' },
];

// NavItem 

interface NavItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  collapsed: boolean;
  onClick?: () => void;
}

function NavItem({ to, icon: Icon, label, collapsed, onClick }: NavItemProps) {
  const location = useLocation();
  // Whole segments, and /crm (My CRM) only exactly: /crm/igv is the
  // department's CRM, a different page with its own entry.
  const isActive =
    location.pathname === to || (to !== '/crm' && location.pathname.startsWith(`${to}/`));

  const link = (
    <NavLink
      to={to}
      onClick={onClick}
      id={`nav-${to.replace('/', '')}`}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
        // Hover uses the same filled treatment as the selected state, so the
        // preview lands on exactly the colour the click will produce.
        isActive
          ? 'bg-(--nav-active)/15 text-(--nav-active)'
          : 'text-sidebar-foreground/70 hover:bg-(--nav-active)/10 hover:text-(--nav-active)',
        collapsed && 'justify-center px-2',
      )}
    >
      <Icon size={18} className="shrink-0" />
      {!collapsed && <span>{label}</span>}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger>{link}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return link;
}

/*
  The LCP's department switcher.

  Shaped like a NavItem but it is a button, not a link: picking a department
  changes which one the whole app is scoped to rather than moving to a route.
  Every page then keeps working exactly as it does for a VP, which is the
  point of modelling an LCP as "a VP who can move".
*/
function DepartmentItem({
  code,
  departmentId,
  collapsed,
  isActive,
  isPending,
  onSelect,
}: {
  code: DepartmentCode;
  departmentId: string;
  collapsed: boolean;
  isActive: boolean;
  isPending: boolean;
  onSelect: (departmentId: string) => void;
}) {
  const brand = departmentBrand(code);
  const label = brand?.fullName ?? code;

  const button = (
    <button
      type="button"
      id={`nav-dept-${code.toLowerCase()}`}
      disabled={isPending}
      onClick={() => onSelect(departmentId)}
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
        isActive
          ? 'bg-(--nav-active)/15 text-(--nav-active)'
          : 'text-sidebar-foreground/70 hover:bg-(--nav-active)/10 hover:text-(--nav-active)',
        collapsed && 'justify-center px-2',
        isPending && 'opacity-60',
      )}
    >
      {brand?.logo ? (
        <img src={brand.logo} alt="" className="h-[18px] w-[18px] shrink-0 object-contain" />
      ) : collapsed ? (
        // BD has no artwork and no icon: collapsed, its code stands in.
        <span className="text-[11px] font-bold" style={{ color: brand?.color }}>{code}</span>
      ) : (
        // Keeps its name aligned with the others'.
        <span className="w-[18px] shrink-0" aria-hidden />
      )}
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger>{button}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs">{label}</TooltipContent>
      </Tooltip>
    );
  }
  return button;
}

// Logout — same shape as NavItem, red only on hover.

function LogoutItem({
  collapsed,
  onLogout,
}: {
  collapsed: boolean;
  onLogout: () => void;
}) {
  const button = (
    <button
      id="nav-logout"
      type="button"
      onClick={onLogout}
      aria-label="Logout"
      className={cn(
        'w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
        'text-sidebar-foreground/70 hover:bg-destructive/15 hover:text-destructive',
        collapsed && 'justify-center px-2',
      )}
    >
      <LogOut size={18} className="shrink-0" />
      {!collapsed && <span>Logout</span>}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger>{button}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs">Logout</TooltipContent>
      </Tooltip>
    );
  }
  return button;
}

// Section label (hidden when collapsed)

function SectionLabel({ label, collapsed }: { label: string; collapsed: boolean }) {
  if (collapsed) return null;
  return (
    <p className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/35 select-none">
      {label}
    </p>
  );
}

// Sidebar body

interface SidebarBodyProps {
  collapsed: boolean;
  onNavClick?: () => void;
}

export function SidebarBody({ collapsed, onNavClick }: SidebarBodyProps) {
  const { logout, user } = useAuth();
  const isLcp = canSwitchDepartment(user?.role);
  const deptCode = codeFromDepartmentId(user?.departmentId);
  const brand = departmentBrand(deptCode);

  // Only the LCP and Admin need the list, so it is not fetched for anyone else.
  const { data: departments = [] } = useDepartments(isLcp);
  const { mutate: switchDepartment, isPending: isSwitching } = useSwitchDepartment();

  /*
    Who keeps a CRM of their own: members, team leaders and VPs of IGV, IGT
    and BD (BD sells too, besides reviewing the other two). Not the LCP or
    Admin (spec §6).
  */
  const hasOwnCrm = !isLcp && !!brand;
  const isTeam = user?.role === 'TEAM_LEADER' || isVpLevel(user?.role);
  // Requests and Members: the department's VP, and the LCP and Admin for the
  // department they have selected.
  const isDepartmentVp = isVpLevel(user?.role);

  return (
    <TooltipProvider>
      <div
        className={cn(
          'flex h-full flex-col bg-sidebar text-sidebar-foreground transition-all duration-200',
          collapsed ? 'w-16' : 'w-64',
        )}
        /* The active nav colour follows the department, so IGV, IGT and BD
           each get their own accent without branching in every NavItem. */
        style={
          {
            '--nav-active': brand?.color ?? 'var(--sidebar-primary)',
          } as React.CSSProperties
        }
      >
        {/* Logo: the department's own mark, sized to fill the sidebar width.
            The programme is already obvious from the artwork, so no caption. */}
        <div className={cn('px-4 py-4', collapsed && 'px-2')}>
          {brand?.logo && brand.homeLogo ? (
            /*
              Two artworks: the wordmark for the expanded rail, the compact
              mark for the collapsed rail — a wordmark shrunk to 36px is
              unreadable. Kept aligned left so the mark lines up with the nav
              icons below.
            */
            <img
              src={collapsed ? brand.logo : brand.homeLogo}
              alt={brand.label}
              className={cn(
                'object-contain',
                collapsed ? 'h-9 w-9 mx-auto' : 'h-11 w-auto object-left',
              )}
            />
          ) : (
            /*
              No product artwork — BD, or a department not loaded yet — so the
              app's own wordmark stands in, in the brand face the header uses,
              coloured for the department when there is one.
            */
            <div className={cn('flex h-11 flex-col justify-center', collapsed && 'items-center')}>
              <span
                className={cn('leading-none', collapsed ? 'text-lg' : 'text-2xl')}
                style={{ fontFamily: 'var(--font-brand)', color: brand?.color ?? 'var(--aiesec-blue)' }}
              >
                {collapsed ? 'ICX' : 'ICX Hub'}
              </span>
              {!collapsed && brand && (
                <span className="mt-1 truncate text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                  {brand.fullName}
                </span>
              )}
            </div>
          )}
        </div>

        <Separator className="bg-sidebar-border" />

        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">

          {/*
            The LCP and Admin keep no CRM of their own, so "My CRM" would
            always be empty. The departments take that space instead, since
            choosing one is what they actually do here.
          */}
          {isLcp && (
            <>
              <SectionLabel label="Departments" collapsed={collapsed} />
              {departments.map((d) => (
                <DepartmentItem
                  key={d.id}
                  code={d.code}
                  departmentId={d.id}
                  collapsed={collapsed}
                  isActive={d.id === user?.departmentId}
                  isPending={isSwitching}
                  onSelect={(id) => {
                    onNavClick?.();
                    if (id !== user?.departmentId) switchDepartment(id);
                  }}
                />
              ))}
            </>
          )}

          {hasOwnCrm && (
            <>
              <SectionLabel label="Personal" collapsed={collapsed} />
              {personalNav(!!brand?.hasCrm).map((item) => (
                <NavItem key={item.to} {...item} collapsed={collapsed} onClick={onNavClick} />
              ))}
              {/* Members: their own applicants only (above), and Approved EPs
                  read-only. Applicants and Manual Applicants are from TL up. */}
              {!isTeam && brand?.hasCrm && (
                <NavItem to="/approved" icon={BadgeCheck} label="Approved EPs" collapsed={collapsed} onClick={onNavClick} />
              )}
            </>
          )}

          {/*
            The department's shared views. BD sees them whatever its role,
            because reviewing the two CRMs is all BD does; elsewhere they start
            at Team Leader.
          */}
          {(isTeam || deptCode === 'BD') && (
            <>
              {!collapsed && (hasOwnCrm || isLcp) && <Separator className="bg-sidebar-border my-2" />}
              <SectionLabel label={deptCode === 'BD' ? 'Review' : 'Department'} collapsed={collapsed} />
              {departmentNav(user?.role, deptCode).map((item) => (
                <NavItem key={item.to} {...item} collapsed={collapsed} onClick={onNavClick} />
              ))}
              {/* EXPA (spec §11): IGV and IGT only, never BD. */}
              {brand?.hasCrm && (
                <>
                  <NavItem to="/applicants" icon={Inbox} label="Applicants" collapsed={collapsed} onClick={onNavClick} />
                  <NavItem to="/manual-applicants" icon={UserRoundPlus} label="Manual Applicants" collapsed={collapsed} onClick={onNavClick} />
                  <NavItem to="/approved" icon={BadgeCheck} label="Approved EPs" collapsed={collapsed} onClick={onNavClick} />
                </>
              )}
              {isDepartmentVp &&
                VP_NAV.map((item) => (
                  <NavItem key={item.to} {...item} collapsed={collapsed} onClick={onNavClick} />
                ))}
              {/*
                Admin area — the owner of the installation only. Last, so it
                reads as a level above the department work above it.
              */}
              {isAdmin(user?.role) && (
                <NavItem to="/admin" icon={ShieldCheck} label="Admin" collapsed={collapsed} onClick={onNavClick} />
              )}
            </>
          )}

        </nav>

        {/* Who is signed in — clickable, opens the profile — then the way out. */}
        <div className="px-2 pb-3 space-y-1">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger>
                <NavLink
                  to="/settings"
                  onClick={onNavClick}
                  className="flex justify-center py-1 rounded-lg hover:bg-sidebar-accent/60 transition-colors"
                >
                  <UserAvatar
                    fullName={user?.fullName}
                    email={user?.email}
                    avatarUrl={user?.avatarUrl}
                    className="h-9 w-9"
                  />
                </NavLink>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                {user?.fullName} · {roleLabel(user?.role, deptCode)}
              </TooltipContent>
            </Tooltip>
          ) : (
            <NavLink
              to="/settings"
              onClick={onNavClick}
              className="flex items-center gap-2.5 rounded-lg bg-sidebar-accent/40 hover:bg-sidebar-accent/70 transition-colors px-2.5 py-2 min-w-0"
            >
              <UserAvatar
                fullName={user?.fullName}
                email={user?.email}
                avatarUrl={user?.avatarUrl}
                className="h-9 w-9"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-sm font-semibold truncate">{user?.fullName}</p>
                  {/* Short code beside the name: the sidebar is narrow, and
                      "Vice President" pushed the email onto a third line. */}
                  <span className="shrink-0 rounded px-1 py-0.5 text-[9px] font-bold leading-none bg-(--nav-active)/15 text-(--nav-active)">
                    {roleCode(user?.role, deptCode)}
                  </span>
                </div>
                <p className="text-[10px] text-sidebar-foreground/50 truncate">
                  {user?.email}
                </p>
              </div>
            </NavLink>
          )}

          {/* Logout: shaped exactly like a nav link, so the sidebar reads as
              one list. Only the hover colour marks it out as destructive. */}
          <LogoutItem collapsed={collapsed} onLogout={logout} />
        </div>
      </div>
    </TooltipProvider>
  );
}
