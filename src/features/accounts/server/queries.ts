import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import { rolesCan } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

export type AccountRow = {
  id: string;
  name: string;
  email: string | null;
  accountType: string;
  roleKey: string;
  userId: string | null;
  profileId: string;
  invitationStatus: string;
  active: boolean;
  lastSignInAt: string | null;
  profileHref: string;
  schoolName: string;
};

type AuthActivity = {
  lastSignInAt: string | null;
  confirmedAt: string | null;
};

async function loadAuthActivity(): Promise<Map<string, AuthActivity>> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    return new Map(
      (data?.users ?? []).map((user) => [
        user.id,
        {
          lastSignInAt: user.last_sign_in_at ?? null,
          confirmedAt: user.email_confirmed_at ?? null,
        },
      ]),
    );
  } catch {
    // Auth lookup is best-effort; the account table still renders without it.
    return new Map();
  }
}

export async function listAccountManagementRows(): Promise<AccountRow[]> {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage") && !rolesCan(context.dashboardRoles, "teachers.manage")) return [];

  const [schoolResult, { data: teachers }, { data: students }, { data: guardians }, { data: invitations }, { data: roleRows }, { data: userRoles }, authActivity] = await Promise.all([
    supabase.from("schools").select("name").eq("id", schoolId).maybeSingle(),
    supabase.from("teachers").select("id,user_id,first_name,last_name,email,status").eq("school_id", schoolId),
    supabase.from("students").select("id,user_id,first_name,last_name,email,status").eq("school_id", schoolId).is("deleted_at", null),
    supabase.from("guardians").select("id,user_id,first_name,last_name,email").eq("school_id", schoolId),
    supabase.from("account_invitations").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
    supabase.from("roles").select("id,key"),
    supabase.from("user_roles").select("user_id,role_id,disabled_at").eq("school_id", schoolId),
    loadAuthActivity(),
  ]);

  const schoolName = schoolResult.data?.name ?? "";
  const lastSignInFor = (userId: string | null) =>
    userId ? (authActivity.get(userId)?.lastSignInAt ?? null) : null;

  const roleKeyById = new Map((roleRows ?? []).map((r) => [r.id, r.key]));
  const disabledByUserRole = new Map((userRoles ?? []).map((ur) => [`${ur.user_id}:${roleKeyById.get(ur.role_id) ?? ""}`, Boolean(ur.disabled_at)]));

  const latestInvite = new Map<string, string>();
  for (const inv of invitations ?? []) {
    const k = `${inv.profile_type}:${inv.profile_id}`;
    if (!latestInvite.has(k)) latestInvite.set(k, inv.status);
  }

  const rows: AccountRow[] = [];
  for (const t of teachers ?? []) {
    rows.push({
      id: `teacher:${t.id}`,
      profileId: t.id,
      userId: t.user_id,
      name: `${t.first_name} ${t.last_name}`.trim(),
      email: t.email,
      accountType: "Teacher",
      roleKey: "teacher",
      invitationStatus: latestInvite.get(`teacher:${t.id}`) ?? (t.user_id ? "accepted" : "not invited"),
      active: t.status !== "inactive" && !(t.user_id ? disabledByUserRole.get(`${t.user_id}:teacher`) : false),
      lastSignInAt: lastSignInFor(t.user_id),
      profileHref: `/dashboard/administrator/teachers/${t.id}`,
      schoolName,
    });
  }
  for (const s of students ?? []) {
    rows.push({
      id: `student:${s.id}`,
      profileId: s.id,
      userId: s.user_id,
      name: `${s.first_name} ${s.last_name}`.trim(),
      email: s.email,
      accountType: "Student",
      roleKey: "student",
      invitationStatus: latestInvite.get(`student:${s.id}`) ?? (s.user_id ? "accepted" : "not invited"),
      active: !["suspended", "withdrawn", "inactive"].includes(s.status) && !(s.user_id ? disabledByUserRole.get(`${s.user_id}:student`) : false),
      lastSignInAt: lastSignInFor(s.user_id),
      profileHref: `/dashboard/administrator/students/${s.id}`,
      schoolName,
    });
  }
  for (const g of guardians ?? []) {
    rows.push({
      id: `guardian:${g.id}`,
      profileId: g.id,
      userId: g.user_id,
      name: `${g.first_name} ${g.last_name}`.trim(),
      email: g.email,
      accountType: "Parent/Guardian",
      roleKey: "parent",
      invitationStatus: latestInvite.get(`guardian:${g.id}`) ?? (g.user_id ? "accepted" : "not invited"),
      active: !(g.user_id ? disabledByUserRole.get(`${g.user_id}:parent`) : false),
      lastSignInAt: lastSignInFor(g.user_id),
      profileHref: `/dashboard/administrator/parents/${g.id}`,
      schoolName,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listInvitations() {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage") && !rolesCan(context.dashboardRoles, "teachers.manage")) return [];
  const { data } = await supabase.from("account_invitations").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(100);
  const invitations = data ?? [];

  // Lightweight reconciliation: once the invited auth user has confirmed or
  // signed in, mark the tracked invitation accepted. Supabase remains the token
  // authority; this only keeps the admin view accurate.
  const pending = invitations.filter((invitation) => invitation.status === "pending" && invitation.user_id);
  if (pending.length > 0) {
    const activity = await loadAuthActivity();
    const acceptedIds = pending
      .filter((invitation) => {
        const entry = invitation.user_id ? activity.get(invitation.user_id) : undefined;
        return Boolean(entry?.lastSignInAt || entry?.confirmedAt);
      })
      .map((invitation) => invitation.id);

    if (acceptedIds.length > 0) {
      const acceptedAt = new Date().toISOString();
      const admin = createAdminClient();
      await admin
        .from("account_invitations")
        .update({ status: "accepted", accepted_at: acceptedAt })
        .in("id", acceptedIds)
        .eq("school_id", schoolId)
        .eq("status", "pending");
      for (const invitation of invitations) {
        if (acceptedIds.includes(invitation.id)) {
          invitation.status = "accepted";
          invitation.accepted_at = acceptedAt;
        }
      }
    }
  }

  return invitations;
}

/** Schools available to a platform administrator when inviting a school admin. */
export async function listSchoolsForAdminInvite(): Promise<Array<{ id: string; name: string; shortName: string | null }>> {
  const admin = createAdminClient();
  const { data } = await admin.from("schools").select("id,name,short_name").order("name", { ascending: true });
  return (data ?? []).map((school) => ({
    id: school.id,
    name: school.name,
    shortName: school.short_name,
  }));
}
