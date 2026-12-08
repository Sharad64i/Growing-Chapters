import { describe, expect, it } from "vitest";

import {
  canAccessDashboardRole,
  dashboardHomeHref,
  dashboardRolePriority,
  dashboardRolesForRoleKeys,
  isRoleKey,
  primaryDashboardRole,
  roleToDashboardRole,
} from "@/lib/auth/roles";

describe("role mapping", () => {
  it("maps every database role to a dashboard workspace", () => {
    expect(roleToDashboardRole).toEqual({
      platform_admin: "administrator",
      school_admin: "administrator",
      principal: "administrator",
      accountant: "administrator",
      teacher: "teacher",
      counsellor: "teacher",
      student: "student",
      parent: "parent",
    });
  });

  it("recognises only known role keys", () => {
    expect(isRoleKey("school_admin")).toBe(true);
    expect(isRoleKey("administrator")).toBe(false);
    expect(isRoleKey("guest")).toBe(false);
  });
});

describe("dashboardRolesForRoleKeys", () => {
  it("de-duplicates roles that share a workspace", () => {
    expect(
      dashboardRolesForRoleKeys(["platform_admin", "principal", "school_admin"]),
    ).toEqual(["administrator"]);
  });

  it("orders workspaces by priority regardless of input order", () => {
    expect(dashboardRolesForRoleKeys(["parent", "student", "teacher"])).toEqual([
      "teacher",
      "student",
      "parent",
    ]);
  });

  it("places administrator first for a multi-role user", () => {
    expect(
      dashboardRolesForRoleKeys(["teacher", "school_admin", "parent"]),
    ).toEqual(["administrator", "teacher", "parent"]);
    expect(dashboardRolePriority[0]).toBe("administrator");
  });

  it("ignores unknown keys", () => {
    expect(dashboardRolesForRoleKeys(["guest", "student", "unknown"])).toEqual([
      "student",
    ]);
  });

  it("returns an empty list when no roles are held", () => {
    expect(dashboardRolesForRoleKeys([])).toEqual([]);
  });
});

describe("primaryDashboardRole", () => {
  it("returns the highest-priority workspace", () => {
    expect(primaryDashboardRole(["counsellor", "school_admin"])).toBe(
      "administrator",
    );
    expect(primaryDashboardRole(["parent", "teacher"])).toBe("teacher");
  });

  it("returns null when the user has no recognised role", () => {
    expect(primaryDashboardRole([])).toBeNull();
    expect(primaryDashboardRole(["guest"])).toBeNull();
  });
});

describe("canAccessDashboardRole", () => {
  it("allows a workspace unlocked by any held role", () => {
    expect(canAccessDashboardRole(["counsellor"], "teacher")).toBe(true);
    expect(canAccessDashboardRole(["accountant"], "administrator")).toBe(true);
  });

  it("denies workspaces the user does not hold", () => {
    expect(canAccessDashboardRole(["student"], "teacher")).toBe(false);
    expect(canAccessDashboardRole(["parent"], "student")).toBe(false);
    expect(canAccessDashboardRole([], "administrator")).toBe(false);
  });
});

describe("dashboardHomeHref", () => {
  it("builds the workspace home path", () => {
    expect(dashboardHomeHref("parent")).toBe("/dashboard/parent");
  });
});
