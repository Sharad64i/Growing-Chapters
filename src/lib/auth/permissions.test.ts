import { describe, expect, it } from "vitest";

import {
  permissionsForRoles,
  roleCan,
  rolesCan,
  type Permission,
} from "@/lib/auth/permissions";

const allPermissions: Permission[] = [
  "school.manage",
  "academics.manage",
  "students.read",
  "students.manage",
  "students.documents",
  "teachers.read",
  "teachers.manage",
  "roles.manage",
];

describe("roleCan", () => {
  it("gives administrators every management permission", () => {
    for (const permission of allPermissions) {
      expect(roleCan("administrator", permission)).toBe(true);
    }
  });

  it("limits teachers to reading students and teachers", () => {
    expect(roleCan("teacher", "students.read")).toBe(true);
    expect(roleCan("teacher", "teachers.read")).toBe(true);
    expect(roleCan("teacher", "teachers.manage")).toBe(false);
    expect(roleCan("teacher", "students.manage")).toBe(false);
    expect(roleCan("teacher", "academics.manage")).toBe(false);
    expect(roleCan("teacher", "roles.manage")).toBe(false);
  });

  it("gives students and parents no management permissions", () => {
    for (const role of ["student", "parent"] as const) {
      for (const permission of allPermissions) {
        expect(roleCan(role, permission)).toBe(false);
      }
    }
  });
});

describe("rolesCan", () => {
  it("grants a permission held by any role in the set", () => {
    expect(rolesCan(["student", "teacher"], "students.read")).toBe(true);
    expect(rolesCan(["student", "parent"], "students.read")).toBe(false);
  });

  it("denies everything for an empty role set", () => {
    expect(rolesCan([], "students.read")).toBe(false);
  });
});

describe("permissionsForRoles", () => {
  it("unions permissions without duplicates", () => {
    const permissions = permissionsForRoles([
      "administrator",
      "teacher",
      "parent",
    ]);

    expect(new Set(permissions).size).toBe(permissions.length);
    expect(permissions.sort()).toEqual([...allPermissions].sort());
  });

  it("returns an empty list when no roles are held", () => {
    expect(permissionsForRoles([])).toEqual([]);
  });
});
