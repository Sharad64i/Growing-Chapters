"use server";

import { revalidatePath } from "next/cache";

import { guardianInviteSchema, guardianLinkSchema, guardianSchema, parentMessageSchema } from "@/features/parents/schemas/parent";
import { rolesCan } from "@/lib/auth/permissions";
import { errorState, formValues, nullify, successState, type FormState } from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";
import { createAdminClient } from "@/lib/supabase/admin";

const NO_PERMISSION = "You do not have permission to manage guardian records.";

async function requireGuardianManager() {
  const client = await getSchoolClient();
  if (!rolesCan(client.context.dashboardRoles, "students.manage")) return null;
  return client;
}

function dbError(message: string, code?: string): FormState {
  if (code === "23505") return { status: "error", message: "This record already exists." };
  if (code === "23503") return { status: "error", message: "This record is linked to other data." };
  return { status: "error", message };
}

function revalidateParentAreas(guardianId?: string) {
  revalidatePath("/dashboard/administrator/parents");
  revalidatePath("/dashboard/parent");
  revalidatePath("/dashboard/parent/announcements");
  revalidatePath("/dashboard/parent/messages");
  if (guardianId) revalidatePath(`/dashboard/administrator/parents/${guardianId}`);
}

export async function createGuardianAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireGuardianManager();
  if (!client) return errorState(NO_PERMISSION);

  const parsed = guardianSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("guardians")
    .insert({ ...nullify(parsed.data), school_id: client.schoolId })
    .select("id")
    .single();

  if (error || !data) return dbError("Could not create the guardian.", error?.code);

  revalidateParentAreas(data.id);
  return successState("Guardian created.");
}

export async function updateGuardianAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireGuardianManager();
  if (!client) return errorState(NO_PERMISSION);

  const id = String(formData.get("id") ?? "");
  const parsed = guardianSchema.safeParse(formValues(formData));
  if (!id) return errorState("Missing guardian reference.");
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { error } = await admin
    .from("guardians")
    .update(nullify(parsed.data))
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) return dbError("Could not update the guardian.", error.code);

  revalidateParentAreas(id);
  return successState("Guardian updated.");
}

export async function inviteGuardianAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireGuardianManager();
  if (!client) return errorState(NO_PERMISSION);

  const guardianId = String(formData.get("guardian_id") ?? "");
  const parsed = guardianInviteSchema.safeParse(formValues(formData));
  if (!guardianId) return errorState("Missing guardian reference.");
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { data: guardian } = await admin
    .from("guardians")
    .select("id, user_id")
    .eq("id", guardianId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (!guardian) return errorState("That guardian could not be found.");
  if (guardian.user_id) return errorState("This guardian already has a linked account.");

  const { data: roleRow } = await admin.from("roles").select("id").eq("key", "parent").maybeSingle();
  if (!roleRow) return errorState("Could not prepare the parent role.");

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { first_name: parsed.data.first_name, last_name: parsed.data.last_name },
  });
  if (inviteError || !invited.user) {
    return errorState(inviteError?.message?.includes("already") ? "An account with this email already exists." : "Could not invite this guardian.");
  }

  const userId = invited.user.id;
  const { error: roleErr } = await admin.from("user_roles").insert({ user_id: userId, role_id: roleRow.id, school_id: client.schoolId });
  if (roleErr) return dbError("Could not assign the parent role.", roleErr.code);

  const { error: linkErr } = await admin
    .from("guardians")
    .update({ user_id: userId, email: parsed.data.email, first_name: parsed.data.first_name, last_name: parsed.data.last_name })
    .eq("id", guardianId)
    .eq("school_id", client.schoolId);
  if (linkErr) return dbError("Invitation sent, but linking failed.", linkErr.code);

  revalidateParentAreas(guardianId);
  return successState("Invitation sent. The guardian can set a password from their email.");
}

export async function linkGuardianStudentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireGuardianManager();
  if (!client) return errorState(NO_PERMISSION);

  const guardianId = String(formData.get("guardian_id") ?? "");
  const parsed = guardianLinkSchema.safeParse(formValues(formData));
  if (!guardianId) return errorState("Missing guardian reference.");
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  // Verify both belong to same school.
  const [{ data: guardian }, { data: student }] = await Promise.all([
    admin.from("guardians").select("id").eq("id", guardianId).eq("school_id", client.schoolId).maybeSingle(),
    admin.from("students").select("id").eq("id", parsed.data.student_id).eq("school_id", client.schoolId).maybeSingle(),
  ]);
  if (!guardian || !student) return errorState("Guardian or student not found in this school.");

  if (parsed.data.is_primary) {
    await admin.from("student_guardians").update({ is_primary: false }).eq("school_id", client.schoolId).eq("student_id", parsed.data.student_id).eq("is_primary", true);
  }

  const { error } = await admin.from("student_guardians").insert({
    school_id: client.schoolId,
    guardian_id: guardianId,
    student_id: parsed.data.student_id,
    relationship: parsed.data.relationship,
    is_primary: parsed.data.is_primary,
    is_emergency_contact: parsed.data.is_emergency_contact,
  });

  if (error) return dbError("Could not link guardian to student.", error.code);

  revalidateParentAreas(guardianId);
  revalidatePath(`/dashboard/administrator/students/${parsed.data.student_id}`);
  return successState("Guardian linked to student.");
}

export async function unlinkGuardianStudentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await requireGuardianManager();
  if (!client) return errorState(NO_PERMISSION);

  const linkId = String(formData.get("link_id") ?? "");
  const guardianId = String(formData.get("guardian_id") ?? "");
  if (!linkId || !guardianId) return errorState("Missing link reference.");

  const admin = createAdminClient();
  const { error } = await admin
    .from("student_guardians")
    .delete()
    .eq("id", linkId)
    .eq("guardian_id", guardianId)
    .eq("school_id", client.schoolId);

  if (error) return dbError("Could not remove this link.", error.code);

  revalidateParentAreas(guardianId);
  return successState("Link removed.");
}

export async function updateMyGuardianProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  // Only a signed-in guardian linked to this school may update their own profile.
  const { data: guardian } = await client.supabase
    .from("guardians")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .maybeSingle();

  if (!guardian) return errorState("No guardian profile is linked to your account.");

  const parsed = guardianSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const admin = createAdminClient();
  const { error } = await admin
    .from("guardians")
    .update(nullify(parsed.data))
    .eq("id", guardian.id)
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id);

  if (error) return dbError("Could not update your profile.", error.code);

  revalidateParentAreas(guardian.id);
  return successState("Profile updated.");
}

export async function sendParentMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const { data: guardian } = await client.supabase
    .from("guardians")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .maybeSingle();
  if (!guardian) return errorState("No guardian profile is linked to your account.");

  const parsed = parentMessageSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  // If student_id is provided, verify guardian is linked to that student.
  if (parsed.data.student_id) {
    const { data: link } = await client.supabase
      .from("student_guardians")
      .select("id")
      .eq("school_id", client.schoolId)
      .eq("guardian_id", guardian.id)
      .eq("student_id", parsed.data.student_id)
      .maybeSingle();
    if (!link) return errorState("You can only message about a linked student.");
  }

  const admin = createAdminClient();
  const { error } = await admin.from("parent_messages").insert({
    school_id: client.schoolId,
    guardian_id: guardian.id,
    student_id: parsed.data.student_id ?? null,
    sender_user_id: client.context.user.id,
    sender_role: "parent",
    subject: parsed.data.subject,
    body: parsed.data.body,
  });

  if (error) return dbError("Could not send the message.", error.code);

  revalidateParentAreas(guardian.id);
  return successState("Message sent.");
}
