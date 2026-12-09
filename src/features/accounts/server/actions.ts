"use server";

import { revalidatePath } from "next/cache";

import { inviteAccountSchema } from "@/features/accounts/schemas/account";
import { getAuthContext } from "@/lib/auth/session";
import { rolesCan } from "@/lib/auth/permissions";
import { errorState, formValues, successState, type FormState } from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";
import { createAdminClient } from "@/lib/supabase/admin";

const NO_PERMISSION = "You do not have permission to manage accounts.";

async function requireManager() {
  const client = await getSchoolClient();
  if (!rolesCan(client.context.dashboardRoles, "students.manage") && !rolesCan(client.context.dashboardRoles, "teachers.manage")) {
    return null;
  }
  return client;
}

function dbError(message: string, code?: string): FormState {
  if (code === "23505") return { status: "error", message: "This record already exists." };
  return { status: "error", message };
}

function revalidateAccounts() {
  revalidatePath("/dashboard/administrator/administration");
  revalidatePath("/dashboard/administrator/students");
  revalidatePath("/dashboard/administrator/teachers");
  revalidatePath("/dashboard/administrator/parents");
}

async function upsertInvitation(args: {
  schoolId: string;
  profileType: "teacher" | "student" | "guardian" | "school_admin";
  profileId: string;
  userId: string | null;
  email: string;
  roleKey: "teacher" | "student" | "parent" | "school_admin";
  invitedBy: string;
}) {
  const admin = createAdminClient();
  await admin.from("account_invitations").insert({
    school_id: args.schoolId,
    profile_type: args.profileType,
    profile_id: args.profileId,
    user_id: args.userId,
    email: args.email,
    role_key: args.roleKey,
    status: "pending",
    invited_by: args.invitedBy,
    last_sent_at: new Date().toISOString(),
  });
}

async function ensureRole(userId: string, roleKey: "teacher" | "student" | "parent" | "school_admin", schoolId: string) {
  const admin = createAdminClient();
  const { data: roleRow } = await admin.from("roles").select("id").eq("key", roleKey).maybeSingle();
  if (!roleRow) throw new Error("ROLE_NOT_FOUND");

  const { data: existing } = await admin
    .from("user_roles")
    .select("id, disabled_at")
    .eq("user_id", userId)
    .eq("role_id", roleRow.id)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (existing) {
    if (existing.disabled_at) {
      await admin.from("user_roles").update({ disabled_at: null, disabled_by: null }).eq("id", existing.id);
    }
    return;
  }

  const { error } = await admin.from("user_roles").insert({ user_id: userId, role_id: roleRow.id, school_id: schoolId });
  if (error) throw error;
}

export async function inviteStudentAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireManager();
  if (!client) return errorState(NO_PERMISSION);

  const studentId = String(formData.get("student_id") ?? "");
  const parsed = inviteAccountSchema.safeParse(formValues(formData));
  if (!studentId) return errorState("Missing student reference.");
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { data: student } = await admin
    .from("students")
    .select("id, user_id")
    .eq("id", studentId)
    .eq("school_id", client.schoolId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!student) return errorState("That student could not be found.");
  if (student.user_id) return errorState("This student already has a linked account.");

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { first_name: parsed.data.first_name, last_name: parsed.data.last_name },
  });
  if (inviteError || !invited.user) {
    return errorState(inviteError?.message?.includes("already") ? "An account with this email already exists." : "Could not invite this student.");
  }

  const userId = invited.user.id;
  try {
    await ensureRole(userId, "student", client.schoolId);
  } catch (e: unknown) {
    const code = typeof e === "object" && e && "code" in e ? String((e as { code?: string }).code) : undefined;
    return dbError("Could not assign the student role.", code);
  }

  const { error: linkErr } = await admin
    .from("students")
    .update({ user_id: userId })
    .eq("id", studentId)
    .eq("school_id", client.schoolId);

  if (linkErr) return dbError("Invitation sent, but linking failed.", linkErr.code);

  await upsertInvitation({
    schoolId: client.schoolId,
    profileType: "student",
    profileId: studentId,
    userId,
    email: parsed.data.email,
    roleKey: "student",
    invitedBy: client.context.user.id,
  });

  revalidateAccounts();
  revalidatePath(`/dashboard/administrator/students/${studentId}`);
  return successState("Invitation sent. The student can set a password from their email.");
}

export async function resendInvitationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireManager();
  if (!client) return errorState(NO_PERMISSION);

  const invitationId = String(formData.get("invitation_id") ?? "");
  if (!invitationId) return errorState("Missing invitation reference.");

  const admin = createAdminClient();
  const { data: invitation } = await admin
    .from("account_invitations")
    .select("*")
    .eq("id", invitationId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (!invitation) return errorState("Invitation not found.");
  if (invitation.status === "revoked") return errorState("This invitation has been revoked.");

  const { error } = await admin.auth.admin.inviteUserByEmail(invitation.email, {
    redirectTo: undefined,
  });
  if (error) {
    // If user already exists, try password reset email as a resend-like recovery.
    await admin.auth.resetPasswordForEmail(invitation.email);
  }

  await admin.from("account_invitations").update({ status: "pending", last_sent_at: new Date().toISOString() }).eq("id", invitationId).eq("school_id", client.schoolId);
  revalidateAccounts();
  return successState("Invitation resent.");
}

export async function revokeInvitationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireManager();
  if (!client) return errorState(NO_PERMISSION);
  const invitationId = String(formData.get("invitation_id") ?? "");
  if (!invitationId) return errorState("Missing invitation reference.");
  const admin = createAdminClient();
  await admin.from("account_invitations").update({ status: "revoked", revoked_at: new Date().toISOString() }).eq("id", invitationId).eq("school_id", client.schoolId);
  revalidateAccounts();
  return successState("Invitation revoked.");
}

async function syncAuthBanForUser(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: activeRoles } = await admin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .is("disabled_at", null)
    .limit(1);

  const hasActiveRoles = (activeRoles?.length ?? 0) > 0;
  // Global auth ban is only used when the user has no active role assignments left.
  // This preserves multi-school users while still revoking access when fully disabled.
  await admin.auth.admin.updateUserById(userId, { ban_duration: hasActiveRoles ? "none" : "876000h" });
}

export async function setAccountAccessAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireManager();
  if (!client) return errorState(NO_PERMISSION);

  const userId = String(formData.get("user_id") ?? "");
  const roleKey = String(formData.get("role_key") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!userId || !roleKey || !["disable", "enable"].includes(action)) return errorState("Missing account reference.");

  const admin = createAdminClient();
  const { data: roleRow } = await admin.from("roles").select("id").eq("key", roleKey).maybeSingle();
  if (!roleRow) return errorState("Role not found.");

  const { error } = await admin
    .from("user_roles")
    .update({ disabled_at: action === "disable" ? new Date().toISOString() : null, disabled_by: action === "disable" ? client.context.user.id : null })
    .eq("user_id", userId)
    .eq("role_id", roleRow.id)
    .eq("school_id", client.schoolId);

  if (error) return dbError("Could not update account access.", error.code);

  // Best-effort auth lock. Supabase does not expose per-user sign-out by id, so a
  // global ban is applied only when no active school roles remain. Disabled-role
  // RLS helpers block the account immediately in the meantime.
  try {
    await syncAuthBanForUser(admin, userId);
  } catch {
    // Do not fail the role update if auth-admin revocation is unavailable; guards + RLS still block access.
  }

  revalidateAccounts();
  return successState(action === "disable" ? "Account access disabled." : "Account access reactivated.");
}

export async function inviteSchoolAdminAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const context = await getAuthContext();
  if (!context) return errorState("You must be signed in.");
  if (!context.roleKeys.includes("platform_admin")) {
    return errorState("Only a platform administrator can invite school administrators.");
  }

  const schoolId = String(formData.get("school_id") ?? "");
  if (!schoolId) return errorState("Select a school for this administrator.");

  const parsed = inviteAccountSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { data: school } = await admin
    .from("schools")
    .select("id, name")
    .eq("id", schoolId)
    .maybeSingle();
  if (!school) return errorState("That school could not be found.");

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { first_name: parsed.data.first_name, last_name: parsed.data.last_name },
  });
  if (inviteError || !invited.user) {
    return errorState(inviteError?.message?.includes("already") ? "An account with this email already exists." : "Could not invite this school administrator.");
  }

  try {
    await ensureRole(invited.user.id, "school_admin", school.id);
  } catch (e: unknown) {
    const code = typeof e === "object" && e && "code" in e ? String((e as { code?: string }).code) : undefined;
    return dbError("Could not assign the school admin role.", code);
  }

  await upsertInvitation({
    schoolId: school.id,
    profileType: "school_admin",
    profileId: invited.user.id,
    userId: invited.user.id,
    email: parsed.data.email,
    roleKey: "school_admin",
    invitedBy: context.user.id,
  });

  revalidateAccounts();
  return successState(`School administrator invitation sent for ${school.name}.`);
}
