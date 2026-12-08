import type { DashboardRole, RoleKey } from "@/types/domain";

/**
 * Database roles are more granular than the four dashboard experiences. Several
 * staff roles share the administrator workspace, and counsellors work inside the
 * teacher workspace for now.
 */
export const roleToDashboardRole: Record<RoleKey, DashboardRole> = {
  platform_admin: "administrator",
  school_admin: "administrator",
  principal: "administrator",
  accountant: "administrator",
  teacher: "teacher",
  counsellor: "teacher",
  student: "student",
  parent: "parent",
};

/**
 * When a user holds more than one role they are sent to the broadest workspace
 * they are allowed to use. The order is deliberate: a school administrator who
 * also teaches lands on the administrator dashboard.
 */
export const dashboardRolePriority: readonly DashboardRole[] = [
  "administrator",
  "teacher",
  "student",
  "parent",
];

const roleKeySet = new Set<string>(Object.keys(roleToDashboardRole));

export function isRoleKey(value: string): value is RoleKey {
  return roleKeySet.has(value);
}

/**
 * Maps any set of database role keys to the dashboard workspaces they unlock,
 * de-duplicated and ordered by priority so the result is stable for UI and
 * redirects.
 */
export function dashboardRolesForRoleKeys(
  roleKeys: readonly string[],
): DashboardRole[] {
  const unlocked = new Set<DashboardRole>();

  for (const key of roleKeys) {
    if (isRoleKey(key)) {
      unlocked.add(roleToDashboardRole[key]);
    }
  }

  return dashboardRolePriority.filter((role) => unlocked.has(role));
}

/**
 * The workspace a user should land on after sign-in. Returns `null` when the
 * user has no recognised role, which the UI treats as "awaiting access".
 */
export function primaryDashboardRole(
  roleKeys: readonly string[],
): DashboardRole | null {
  return dashboardRolesForRoleKeys(roleKeys)[0] ?? null;
}

/**
 * A user may open a workspace only if one of their roles maps to it.
 */
export function canAccessDashboardRole(
  roleKeys: readonly string[],
  role: DashboardRole,
): boolean {
  return dashboardRolesForRoleKeys(roleKeys).includes(role);
}

export function dashboardHomeHref(role: DashboardRole): string {
  return `/dashboard/${role}`;
}
