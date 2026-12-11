"use server";

import { revalidatePath } from "next/cache";

import { evaluationSchema } from "@/features/evaluations/schemas/evaluation";
import {
  errorState,
  formValues,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";

const PATHS = {
  administrator: "/dashboard/administrator/evaluations",
  teacher: "/dashboard/teacher/evaluations",
  student: "/dashboard/student/evaluations",
  parent: "/dashboard/parent/evaluations",
} as const;

function revalidateEvaluations() {
  for (const path of Object.values(PATHS)) {
    revalidatePath(path);
  }
}

async function requireStaff() {
  const client = await getSchoolClient();
  const isManager = client.context.dashboardRoles.includes("administrator");
  const isTeacher = client.context.dashboardRoles.includes("teacher");

  if (!isManager && !isTeacher) return null;

  const { data: teacherId } = await client.supabase.rpc("current_teacher_id", {
    target_school_id: client.schoolId,
  });

  return { ...client, isManager, isTeacher, teacherId: teacherId ?? null };
}

async function resolveStaffName(
  client: NonNullable<Awaited<ReturnType<typeof requireStaff>>>,
): Promise<string> {
  if (client.teacherId) {
    const { data } = await client.supabase
      .from("teachers")
      .select("first_name, last_name")
      .eq("school_id", client.schoolId)
      .eq("id", client.teacherId)
      .maybeSingle();

    if (data) {
      return `${data.first_name} ${data.last_name}`.trim();
    }
  }

  const { data: profile } = await client.supabase
    .from("user_profiles")
    .select("first_name, last_name, display_name")
    .eq("user_id", client.context.user.id)
    .maybeSingle();

  if (profile) {
    return (
      profile.display_name ??
      `${profile.first_name} ${profile.last_name}`.trim()
    );
  }

  return "School staff";
}

async function canAccessStudent(
  client: NonNullable<Awaited<ReturnType<typeof requireStaff>>>,
  studentId: string,
): Promise<boolean> {
  if (client.isManager) {
    const { data } = await client.supabase
      .from("students")
      .select("id")
      .eq("school_id", client.schoolId)
      .eq("id", studentId)
      .is("deleted_at", null)
      .maybeSingle();

    return Boolean(data);
  }

  if (!client.teacherId) return false;

  const { data } = await client.supabase.rpc("is_teacher_assigned_to_student", {
    target_student_id: studentId,
  });

  return Boolean(data);
}

export async function saveEvaluationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStaff();

  if (!client) {
    return errorState("You do not have permission to record evaluations.");
  }

  const parsed = evaluationSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;
  const evaluationId = String(formData.get("id") ?? "").trim();

  if (!(await canAccessStudent(client, values.student_id))) {
    return errorState("You can only evaluate students you teach.");
  }

  if (!evaluationId) {
    const { error } = await client.supabase.from("student_feedback").insert({
      school_id: client.schoolId,
      student_id: values.student_id,
      teacher_name: await resolveStaffName(client),
      category: values.category,
      title: values.title,
      body: values.body,
      visible_to_parent: values.visible_to_parent,
      created_by: client.context.user.id,
    });

    if (error) {
      console.error("[evaluations] Create failed", error.code);

      return errorState(
        error.code === "23503"
          ? "That student is not available in this school."
          : error.code === "42501"
            ? "You can only evaluate students you teach."
            : "Could not save the evaluation.",
      );
    }

    revalidateEvaluations();
    return successState("Evaluation saved.");
  }

  const { data: existing } = await client.supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", evaluationId)
    .maybeSingle();

  if (!existing) {
    return errorState("That evaluation could not be found.");
  }

  const canEdit =
    client.isManager || existing.created_by === client.context.user.id;

  if (!canEdit) {
    return errorState("You can only edit evaluations you recorded.");
  }

  const { data: updated, error } = await client.supabase
    .from("student_feedback")
    .update({
      teacher_name: await resolveStaffName(client),
      category: values.category,
      title: values.title,
      body: values.body,
      visible_to_parent: values.visible_to_parent,
    })
    .eq("school_id", client.schoolId)
    .eq("id", evaluationId)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    console.error("[evaluations] Update failed", error?.code ?? "no rows");
    return errorState("Could not update the evaluation.");
  }

  revalidateEvaluations();
  return successState("Evaluation updated.");
}

export async function deleteEvaluationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStaff();

  if (!client) {
    return errorState("You do not have permission to delete evaluations.");
  }

  const evaluationId = String(formData.get("id") ?? "").trim();

  if (!evaluationId) {
    return errorState("Missing evaluation reference.");
  }

  const { data: existing } = await client.supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", evaluationId)
    .maybeSingle();

  if (!existing) {
    return errorState("That evaluation could not be found.");
  }

  if (!client.isManager && existing.created_by !== client.context.user.id) {
    return errorState("You can only delete evaluations you recorded.");
  }

  const { error } = await client.supabase
    .from("student_feedback")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", evaluationId);

  if (error) {
    console.error("[evaluations] Delete failed", error.code);
    return errorState("Could not delete the evaluation.");
  }

  revalidateEvaluations();
  return successState("Evaluation deleted.");
}
