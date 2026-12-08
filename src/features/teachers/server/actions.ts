"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  teacherClassAssignmentSchema,
  teacherInviteSchema,
  teacherSchema,
  teacherSubjectAssignmentSchema,
} from "@/features/teachers/schemas/teacher";
import { rolesCan } from "@/lib/auth/permissions";
import {
  errorState,
  formValues,
  nullify,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";
import { createAdminClient } from "@/lib/supabase/admin";

const PATHS = {
  administratorList: "/dashboard/administrator/teachers",
  teacherAssignments: "/dashboard/teacher/assignments",
} as const;

const NO_MANAGE_PERMISSION =
  "You do not have permission to manage teacher records.";

function databaseError(message: string, code?: string): FormState {
  if (code === "23505") {
    return {
      status: "error",
      message: "That value already exists. Check the employee number or email.",
    };
  }

  if (code === "23503") {
    return {
      status: "error",
      message:
        "This record is still referenced by other data. Remove those links first.",
    };
  }

  return { status: "error", message };
}

function revalidateTeachers(teacherId?: string) {
  revalidatePath(PATHS.administratorList);
  revalidatePath(PATHS.teacherAssignments);

  if (teacherId) {
    revalidatePath(`${PATHS.administratorList}/${teacherId}`);
  }
}

async function requireTeacherManager() {
  const client = await getSchoolClient();

  if (!rolesCan(client.context.dashboardRoles, "teachers.manage")) {
    return null;
  }

  return client;
}

export async function createTeacherAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const parsed = teacherSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("teachers")
    .insert({
      ...nullify(parsed.data),
      school_id: client.schoolId,
      employee_number: parsed.data.employee_number.toUpperCase(),
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[teachers] Create teacher failed", error?.code);
    return databaseError(
      "Could not create the teacher. Check the employee number.",
      error?.code,
    );
  }

  revalidateTeachers(data.id);
  redirect(`${PATHS.administratorList}/${data.id}`);
}

export async function updateTeacherAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = teacherSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing teacher reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("teachers")
    .update({
      ...nullify(parsed.data),
      employee_number: parsed.data.employee_number.toUpperCase(),
    })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[teachers] Update teacher failed", error.code);
    return databaseError("Could not update the teacher.", error.code);
  }

  revalidateTeachers(id);
  return successState("Teacher profile updated.");
}

export async function setTeacherStatusAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!id || !["active", "on_leave", "inactive"].includes(status)) {
    return errorState("Missing teacher reference or status.");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("teachers")
    .update({ status: status as "active" | "on_leave" | "inactive" })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[teachers] Set status failed", error.code);
    return databaseError("Could not update the teacher status.", error.code);
  }

  revalidateTeachers(id);
  return successState("Teacher status updated.");
}

export async function inviteTeacherAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const teacherId = String(formData.get("teacher_id") ?? "");
  const parsed = teacherInviteSchema.safeParse(formValues(formData));

  if (!teacherId) {
    return errorState("Missing teacher reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const admin = createAdminClient();

  const { data: teacher, error: teacherError } = await admin
    .from("teachers")
    .select("id, user_id, school_id")
    .eq("id", teacherId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (teacherError || !teacher) {
    return errorState("That teacher could not be found.");
  }

  if (teacher.user_id) {
    return errorState("This teacher already has a linked account.");
  }

  const { data: roleRow, error: roleError } = await admin
    .from("roles")
    .select("id")
    .eq("key", "teacher")
    .maybeSingle();

  if (roleError || !roleRow) {
    console.error("[teachers] Could not load teacher role", roleError?.code);
    return errorState("Could not prepare the teacher role.");
  }

  const { data: invited, error: inviteError } =
    await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
      data: {
        first_name: parsed.data.first_name,
        last_name: parsed.data.last_name,
      },
    });

  if (inviteError || !invited.user) {
    console.error("[teachers] Invite failed", inviteError?.message);
    return errorState(
      inviteError?.message?.includes("already")
        ? "An account with this email already exists."
        : "Could not invite this teacher. Check the email address.",
    );
  }

  const userId = invited.user.id;

  const { error: roleLinkError } = await admin.from("user_roles").insert({
    user_id: userId,
    role_id: roleRow.id,
    school_id: client.schoolId,
  });

  if (roleLinkError) {
    console.error("[teachers] Could not assign teacher role", roleLinkError.code);
    return databaseError("Could not assign the teacher role.", roleLinkError.code);
  }

  const { error: linkError } = await admin
    .from("teachers")
    .update({
      user_id: userId,
      email: parsed.data.email,
      first_name: parsed.data.first_name,
      last_name: parsed.data.last_name,
    })
    .eq("id", teacherId)
    .eq("school_id", client.schoolId);

  if (linkError) {
    console.error("[teachers] Could not link invited user", linkError.code);
    return databaseError("Invitation sent, but linking the account failed.", linkError.code);
  }

  revalidateTeachers(teacherId);
  return successState("Invitation sent. The teacher can set a password from their email.");
}

export async function addTeacherSubjectAssignmentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const teacherId = String(formData.get("teacher_id") ?? "");
  const parsed = teacherSubjectAssignmentSchema.safeParse(formValues(formData));

  if (!teacherId) {
    return errorState("Missing teacher reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const admin = createAdminClient();
  const { error } = await admin.from("teacher_subject_assignments").insert({
    school_id: client.schoolId,
    teacher_id: teacherId,
    subject_id: parsed.data.subject_id,
    academic_year_id: parsed.data.academic_year_id,
  });

  if (error) {
    console.error("[teachers] Add subject assignment failed", error.code);
    return databaseError("Could not assign this subject.", error.code);
  }

  revalidateTeachers(teacherId);
  return successState("Subject assignment added.");
}

export async function removeTeacherSubjectAssignmentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const teacherId = String(formData.get("teacher_id") ?? "");

  if (!id || !teacherId) {
    return errorState("Missing assignment reference.");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("teacher_subject_assignments")
    .delete()
    .eq("id", id)
    .eq("teacher_id", teacherId)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[teachers] Remove subject assignment failed", error.code);
    return databaseError("Could not remove this assignment.", error.code);
  }

  revalidateTeachers(teacherId);
  return successState("Subject assignment removed.");
}

export async function addTeacherClassAssignmentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const teacherId = String(formData.get("teacher_id") ?? "");
  const parsed = teacherClassAssignmentSchema.safeParse(formValues(formData));

  if (!teacherId) {
    return errorState("Missing teacher reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const admin = createAdminClient();
  const { error } = await admin.from("teacher_class_assignments").insert({
    school_id: client.schoolId,
    teacher_id: teacherId,
    class_id: parsed.data.class_id,
    section_id: parsed.data.section_id ?? null,
    subject_id: parsed.data.subject_id ?? null,
    is_class_teacher: parsed.data.is_class_teacher,
    academic_year_id: parsed.data.academic_year_id,
  });

  if (error) {
    console.error("[teachers] Add class assignment failed", error.code);
    return databaseError("Could not assign this class.", error.code);
  }

  revalidateTeachers(teacherId);
  return successState("Class assignment added.");
}

export async function removeTeacherClassAssignmentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTeacherManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const teacherId = String(formData.get("teacher_id") ?? "");

  if (!id || !teacherId) {
    return errorState("Missing assignment reference.");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("teacher_class_assignments")
    .delete()
    .eq("id", id)
    .eq("teacher_id", teacherId)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[teachers] Remove class assignment failed", error.code);
    return databaseError("Could not remove this assignment.", error.code);
  }

  revalidateTeachers(teacherId);
  return successState("Class assignment removed.");
}
