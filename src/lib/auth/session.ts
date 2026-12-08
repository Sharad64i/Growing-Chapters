import "server-only";

import { cache } from "react";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import {
  dashboardRolesForRoleKeys,
  primaryDashboardRole,
} from "@/lib/auth/roles";
import type { DashboardRole, RoleKey } from "@/types/domain";

export type AuthSchool = {
  id: string;
  name: string;
  shortName: string | null;
  slug: string;
  timezone: string;
  locale: string;
  academicYear: string | null;
};

export type AuthContext = {
  user: {
    id: string;
    email: string;
  };
  profile: {
    firstName: string;
    lastName: string;
    fullName: string;
    avatarUrl: string | null;
  } | null;
  /** Role keys held anywhere, useful for diagnostics and permissions. */
  roleKeys: RoleKey[];
  /** Dashboard workspaces the user may open, ordered by priority. */
  dashboardRoles: DashboardRole[];
  /**
   * The workspace to land on after sign-in. `null` means the user is
   * authenticated but has not been granted a role yet.
   */
  primaryRole: DashboardRole | null;
  /** The school the user is acting in for this request. */
  school: AuthSchool | null;
  /** Every school the user belongs to, ordered by name. */
  schools: AuthSchool[];
};

type RoleLink = {
  role_id: string;
  school_id: string | null;
};

type AuthUser = {
  id: string;
  email?: string | null;
};

async function loadRoles(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  userId: string,
): Promise<{ links: RoleLink[]; keys: RoleKey[] }> {
  const { data: links, error: linkError } = await supabase
    .from("user_roles")
    .select("role_id, school_id")
    .eq("user_id", userId)
    .is("disabled_at", null);

  if (linkError) {
    console.error("[auth] Could not load role assignments", linkError.code);
    return { links: [], keys: [] };
  }

  const roleIds = [...new Set((links ?? []).map((link) => link.role_id))];

  if (roleIds.length === 0) {
    return { links: links ?? [], keys: [] };
  }

  const { data: roles, error: roleError } = await supabase
    .from("roles")
    .select("id, key")
    .in("id", roleIds);

  if (roleError) {
    console.error("[auth] Could not load role catalogue", roleError.code);
    return { links: links ?? [], keys: [] };
  }

  const keys = (roles ?? []).map((role) => role.key).filter(Boolean) as RoleKey[];

  return { links: links ?? [], keys };
}

async function loadSchools(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  schoolIds: string[],
): Promise<AuthSchool[]> {
  if (schoolIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("schools")
    .select("id, name, short_name, slug, timezone, locale")
    .in("id", schoolIds)
    .order("name", { ascending: true });

  if (error) {
    console.error("[auth] Could not load schools", error.code);
    return [];
  }

  const currentYears = await Promise.all(
    (data ?? []).map(async (school) => {
      const { data: year } = await supabase
        .from("academic_years")
        .select("name")
        .eq("school_id", school.id)
        .eq("is_current", true)
        .maybeSingle();

      return {
        id: school.id,
        name: school.name,
        shortName: school.short_name,
        slug: school.slug,
        timezone: school.timezone,
        locale: school.locale,
        academicYear: year?.name ?? null,
      } satisfies AuthSchool;
    }),
  );

  return currentYears;
}

/**
 * Resolves the signed-in user, their roles, and their active school once per
 * request. Returns `null` when there is no Supabase session, which is a normal
 * state in preview mode and for anonymous visitors.
 */
export const getAuthContext = cache(
  async (): Promise<AuthContext | null> => {
    // Session resolution must happen per request. Supabase's client reads the
    // clock while initialising, so without an explicit request boundary Next
    // would try to prerender this and reject the unstable `Date.now()` read.
    await connection();

    const supabase = await createClient();

    if (!supabase) {
      return null;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const authUser: AuthUser = user;

    const [{ data: profile }, roleState] = await Promise.all([
      supabase
        .from("user_profiles")
        .select("first_name, last_name, display_name, avatar_url")
        .eq("user_id", authUser.id)
        .maybeSingle(),
      loadRoles(supabase, authUser.id),
    ]);

    const dashboardRoles = dashboardRolesForRoleKeys(roleState.keys);

    const schoolIds = [
      ...new Set(
        roleState.links
          .map((link) => link.school_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const schools = await loadSchools(supabase, schoolIds);

    const email = authUser.email ?? "";
    const firstName = profile?.first_name ?? "";
    const lastName = profile?.last_name ?? "";
    const fullName =
      profile?.display_name?.trim() ||
      [firstName, lastName].filter(Boolean).join(" ") ||
      email ||
      "Signed-in user";

    return {
      user: { id: authUser.id, email },
      profile: profile
        ? {
            firstName,
            lastName,
            fullName,
            avatarUrl: profile.avatar_url,
          }
        : null,
      roleKeys: roleState.keys,
      dashboardRoles,
      primaryRole: primaryDashboardRole(roleState.keys),
      school: schools[0] ?? null,
      schools,
    };
  },
);
