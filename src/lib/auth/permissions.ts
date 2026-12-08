import type { DashboardRole } from "@/types/domain";

/**
 * Coarse-grained capabilities used by the UI and by server actions to fail
 * closed. They never replace Row Level Security: the database remains the
 * authority, and every query still runs as the signed-in user.
 */
export type Permission =
  | "school.manage"
  | "academics.manage"
  | "students.read"
  | "students.manage"
  | "students.documents"
  | "teachers.read"
  | "teachers.manage"
  | "roles.manage";

const rolePermissions: Record<DashboardRole, readonly Permission[]> = {
  administrator: [
    "school.manage",
    "academics.manage",
    "students.read",
    "students.manage",
    "students.documents",
    "teachers.read",
    "teachers.manage",
    "roles.manage",
  ],
  teacher: ["students.read", "teachers.read"],
  student: [],
  parent: [],
};

export function permissionsForRoles(
  roles: readonly DashboardRole[],
): Permission[] {
  const granted = new Set<Permission>();

  for (const role of roles) {
    for (const permission of rolePermissions[role]) {
      granted.add(permission);
    }
  }

  return [...granted];
}

export function roleCan(
  role: DashboardRole,
  permission: Permission,
): boolean {
  return rolePermissions[role].includes(permission);
}

export function rolesCan(
  roles: readonly DashboardRole[],
  permission: Permission,
): boolean {
  return roles.some((role) => roleCan(role, permission));
}
