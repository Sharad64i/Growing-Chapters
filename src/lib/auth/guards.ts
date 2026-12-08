import "server-only";

import { redirect } from "next/navigation";

import { isDemoMode } from "@/lib/env";
import { getAuthContext, type AuthContext, type AuthSchool } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { DashboardRole } from "@/types/domain";

export const ACCESS_PENDING_PATH = "/access-pending";

/**
 * Route guard for authenticated areas.
 *
 * Preview mode is the one documented exception: it exists so the design can be
 * reviewed before a Supabase project is connected. It is disabled by setting
 * `NEXT_PUBLIC_DEMO_MODE=false` in every deployed environment.
 */
export async function requireAuth(): Promise<AuthContext> {
  const context = await getAuthContext();

  if (context) {
    return context;
  }

  if (isDemoMode) {
    return previewAuthContext();
  }

  redirect("/sign-in");
}

/**
 * Ensures the caller may open a specific role workspace. Signed-in users who
 * hold a different role are sent to their own dashboard rather than shown a
 * dead end. Preview mode can inspect every workspace.
 */
export async function requireRoleAccess(
  role: DashboardRole,
): Promise<AuthContext> {
  const context = await requireAuth();

  // Preview mode without a session may inspect every workspace.
  if (isPreviewContext(context)) {
    return context;
  }

  if (context.dashboardRoles.includes(role)) {
    await assertRoleRecordActive(context, role);
    return context;
  }

  redirect(
    context.primaryRole
      ? `/dashboard/${context.primaryRole}`
      : ACCESS_PENDING_PATH,
  );
}

export type SchoolContext = AuthContext & { school: AuthSchool };

/**
 * Resolves the school that reads and mutations operate on. The id always comes
 * from the caller's membership, never from a form field or query string.
 *
 * Unlike the dashboard preview, this never falls back to sample data: writing
 * without a real session would be a lie, so the caller is sent to sign in.
 */
export async function requireSchoolMembership(): Promise<SchoolContext> {
  const context = await getAuthContext();

  if (!context) {
    redirect("/sign-in");
  }

  if (!context.school) {
    redirect(ACCESS_PENDING_PATH);
  }

  return { ...context, school: context.school };
}

async function assertRoleRecordActive(context: AuthContext, role: DashboardRole) {
  if (!context.school) return;
  const supabase = await createClient();
  if (!supabase) return;
  const userId = context.user.id;
  const schoolId = context.school.id;

  if (role === "teacher") {
    const { data } = await supabase
      .from("teachers")
      .select("status")
      .eq("school_id", schoolId)
      .eq("user_id", userId)
      .maybeSingle();
    if (data?.status === "inactive") redirect(ACCESS_PENDING_PATH);
  }

  if (role === "student") {
    const { data } = await supabase
      .from("students")
      .select("status")
      .eq("school_id", schoolId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (data?.status === "suspended" || data?.status === "withdrawn") redirect(ACCESS_PENDING_PATH);
  }

  // Parents/guardians: no status field on guardian record; access is controlled by link + role.
}

/**
 * A deliberate placeholder identity for preview mode. It is never persisted and
 * every preview screen is labelled as sample data.
 */
export function previewAuthContext(): AuthContext {
  return {
    user: { id: "preview-user", email: "preview@nextchapter.local" },
    profile: {
      firstName: "Preview",
      lastName: "User",
      fullName: "Preview User",
      avatarUrl: null,
    },
    roleKeys: [],
    dashboardRoles: ["administrator", "teacher", "student", "parent"],
    primaryRole: "administrator",
    school: {
      id: "preview-school",
      name: "Northfield International School",
      shortName: "Northfield",
      slug: "northfield",
      timezone: "Asia/Kolkata",
      locale: "en-IN",
      academicYear: "2026–27",
    },
    schools: [],
  };
}

export function isPreviewContext(context: AuthContext): boolean {
  return context.user.id.startsWith("preview");
}
