/**
 * Team role permission system for BatiPro.
 *
 * Three granular team roles layer on top of the admin/user dichotomy:
 * - owner: Full access (contractor who owns the account)
 * - supervisor: Field access — attendance, materials, site notes, tasks. No financials.
 * - accountant: Financial access — payments, checks, payroll, profit. No admin controls.
 *
 * The Admin role (role === "admin") always has unconditional full access.
 */

export type TeamRole = "owner" | "supervisor" | "accountant";

export interface ViewPermission {
  /** Views the role can navigate to. */
  views: string[];
  /** Tabs within views the role can access. */
  tabs: Record<string, string[]>;
  /** Whether the role can see financial/profit data. */
  canSeeFinancials: boolean;
  /** Whether the role can access admin controls. */
  canAccessAdmin: boolean;
  /** Whether the role can manage workers (add/edit/delete). */
  canManageWorkers: boolean;
  /** Whether the role can manage projects (create/edit/delete). */
  canManageProjects: boolean;
}

const ALL_VIEWS = [
  "dashboard", "analytics", "projects", "project-detail", "workforce", "checks",
  "materials", "subcontractors", "equipment", "tasks", "documents", "tools", "settings",
];

const ALL_WORKFORCE_TABS = ["workers", "attendance", "payroll"];
const ALL_MATERIALS_TABS = ["purchases", "price-intel"];
const ALL_TOOLS_TABS = ["calculator", "guide"];

export const ROLE_PERMISSIONS: Record<TeamRole, ViewPermission> = {
  owner: {
    views: [...ALL_VIEWS],
    tabs: {
      workforce: ALL_WORKFORCE_TABS,
      materials: ALL_MATERIALS_TABS,
      tools: ALL_TOOLS_TABS,
    },
    canSeeFinancials: true,
    canAccessAdmin: false, // admin is a separate role, not a team role
    canManageWorkers: true,
    canManageProjects: true,
  },
  supervisor: {
    // Field supervisor: attendance, materials, site tasks, equipment, documents
    // NO financial/profit data, NO admin controls
    views: ["dashboard", "projects", "project-detail", "workforce", "tasks", "equipment", "materials", "documents", "tools", "settings"],
    tabs: {
      workforce: ["workers", "attendance"], // NO payroll tab
      materials: ALL_MATERIALS_TABS,
      tools: ALL_TOOLS_TABS,
    },
    canSeeFinancials: false,
    canAccessAdmin: false,
    canManageWorkers: true,
    canManageProjects: false,
  },
  accountant: {
    // Accountant: payments, checks, payroll, profit, documents
    // NO field operations (attendance, tasks, equipment)
    views: ["dashboard", "projects", "project-detail", "checks", "materials", "documents", "settings"],
    tabs: {
      workforce: ["payroll"],
      materials: ALL_MATERIALS_TABS,
      tools: ALL_TOOLS_TABS,
    },
    canSeeFinancials: true,
    canAccessAdmin: false,
    canManageWorkers: false,
    canManageProjects: false,
  },
};

/**
 * Resolve the effective permissions for a user.
 * Admins always get full access regardless of teamRole.
 */
export function resolvePermissions(role: string, teamRole: string = "owner"): ViewPermission {
  if (role === "admin") {
    // Admin = full access to everything including admin controls
    return {
      views: [...ALL_VIEWS, "admin"],
      tabs: {
        workforce: ALL_WORKFORCE_TABS,
        materials: ALL_MATERIALS_TABS,
        tools: ALL_TOOLS_TABS,
      },
      canSeeFinancials: true,
      canAccessAdmin: true,
      canManageWorkers: true,
      canManageProjects: true,
    };
  }
  const tr = (["owner", "supervisor", "accountant"].includes(teamRole) ? teamRole : "owner") as TeamRole;
  return ROLE_PERMISSIONS[tr];
}

export function canAccessView(perm: ViewPermission, view: string): boolean {
  return perm.views.includes(view);
}

export function canAccessTab(perm: ViewPermission, view: string, tab: string): boolean {
  const allowed = perm.tabs[view];
  if (!allowed) return true; // views without tab restrictions
  return allowed.includes(tab);
}
