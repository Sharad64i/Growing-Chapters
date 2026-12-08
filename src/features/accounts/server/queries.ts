import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import { rolesCan } from "@/lib/auth/permissions";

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
};

export async function listAccountManagementRows(): Promise<AccountRow[]> {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage") && !rolesCan(context.dashboardRoles, "teachers.manage")) return [];

  const [{ data: teachers }, { data: students }, { data: guardians }, { data: invitations }, { data: roleRows }, { data: userRoles }] = await Promise.all([
    supabase.from("teachers").select("id,user_id,first_name,last_name,email,status").eq("school_id", schoolId),
    supabase.from("students").select("id,user_id,first_name,last_name,status").eq("school_id", schoolId).is("deleted_at", null),
    supabase.from("guardians").select("id,user_id,first_name,last_name,email").eq("school_id", schoolId),
    supabase.from("account_invitations").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
    supabase.from("roles").select("id,key"),
    supabase.from("user_roles").select("user_id,role_id,disabled_at").eq("school_id", schoolId),
  ]);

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
    });
  }
  for (const s of students ?? []) {
    rows.push({
      id: `student:${s.id}`,
      profileId: s.id,
      userId: s.user_id,
      name: `${s.first_name} ${s.last_name}`.trim(),
      email: null,
      accountType: "Student",
      roleKey: "student",
      invitationStatus: latestInvite.get(`student:${s.id}`) ?? (s.user_id ? "accepted" : "not invited"),
      active: !["suspended", "withdrawn", "inactive"].includes(s.status) && !(s.user_id ? disabledByUserRole.get(`${s.user_id}:student`) : false),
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
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listInvitations() {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage") && !rolesCan(context.dashboardRoles, "teachers.manage")) return [];
  const { data } = await supabase.from("account_invitations").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(100);
  return data ?? [];
}
