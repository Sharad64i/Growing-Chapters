"use server";

import { revalidatePath } from "next/cache";

import {
  academicYearSchema,
  classSchema,
  sectionSchema,
  subjectSchema,
} from "@/features/academics/schemas/academics";
import { rolesCan } from "@/lib/auth/permissions";
import {
  errorState,
  formValues,
  nullify,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";

const PATHS = {
  years: "/dashboard/administrator/academics",
  classes: "/dashboard/administrator/academics/classes",
  sections: "/dashboard/administrator/academics/sections",
  subjects: "/dashboard/administrator/academics/subjects",
} as const;

const ALL_PATHS = Object.values(PATHS);

const NO_PERMISSION =
  "You do not have permission to manage the academic structure.";

async function requireManager() {
  const client = await getSchoolClient();

  if (!rolesCan(client.context.dashboardRoles, "academics.manage")) {
    return null;
  }

  return client;
}

function databaseError(message: string, code?: string): FormState {
  if (code === "23505") {
    return {
      status: "error",
      message: "That value already exists. Choose a different name or code.",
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

function revalidateAcademics() {
  for (const path of ALL_PATHS) {
    revalidatePath(path);
  }
}

/* ------------------------------- Academic years ------------------------------ */

export async function createAcademicYearAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const parsed = academicYearSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  if (parsed.data.is_current) {
    await client.supabase
      .from("academic_years")
      .update({ is_current: false })
      .eq("school_id", client.schoolId)
      .eq("is_current", true);
  }

  const { error } = await client.supabase.from("academic_years").insert({
    ...parsed.data,
    school_id: client.schoolId,
  });

  if (error) {
    console.error("[academics] Create academic year failed", error.code);
    return databaseError("Could not create the academic year.", error.code);
  }

  revalidateAcademics();

  return successState("Academic year created.");
}

export async function updateAcademicYearAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = academicYearSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing academic year reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  if (parsed.data.is_current) {
    const { error: clearError } = await client.supabase
      .from("academic_years")
      .update({ is_current: false })
      .eq("school_id", client.schoolId)
      .eq("is_current", true)
      .neq("id", id);

    if (clearError) {
      return databaseError("Could not update the current year.", clearError.code);
    }
  }

  const { error } = await client.supabase
    .from("academic_years")
    .update(parsed.data)
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[academics] Update academic year failed", error.code);
    return databaseError("Could not update the academic year.", error.code);
  }

  revalidateAcademics();

  return successState("Academic year updated.");
}

export async function setCurrentAcademicYearAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing academic year reference.");
  }

  const { error: clearError } = await client.supabase
    .from("academic_years")
    .update({ is_current: false })
    .eq("school_id", client.schoolId)
    .eq("is_current", true);

  if (clearError) {
    return databaseError("Could not change the current year.", clearError.code);
  }

  const { error } = await client.supabase
    .from("academic_years")
    .update({ is_current: true, status: "active" })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError("Could not mark the year as current.", error.code);
  }

  revalidateAcademics();

  return successState("Current academic year updated.");
}

export async function deleteAcademicYearAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing academic year reference.");
  }

  const { error } = await client.supabase
    .from("academic_years")
    .delete()
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError(
      "This year is still used by sections. Remove those sections first.",
      error.code,
    );
  }

  revalidateAcademics();

  return successState("Academic year removed.");
}

/* ----------------------------------- Classes ---------------------------------- */

export async function createClassAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const parsed = classSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase.from("classes").insert({
    ...nullify(parsed.data),
    school_id: client.schoolId,
  });

  if (error) {
    return databaseError("Could not create the class.", error.code);
  }

  revalidateAcademics();

  return successState("Class created.");
}

export async function updateClassAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = classSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing class reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase
    .from("classes")
    .update(nullify(parsed.data))
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError("Could not update the class.", error.code);
  }

  revalidateAcademics();

  return successState("Class updated.");
}

export async function deleteClassAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing class reference.");
  }

  const { error } = await client.supabase
    .from("classes")
    .delete()
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError(
      "This class still has sections or students. Move them first.",
      error.code,
    );
  }

  revalidateAcademics();

  return successState("Class removed.");
}

/* ---------------------------------- Sections ---------------------------------- */

export async function createSectionAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const parsed = sectionSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase.from("sections").insert({
    ...nullify(parsed.data),
    name: parsed.data.name.toUpperCase(),
    school_id: client.schoolId,
  });

  if (error) {
    return databaseError(
      "Could not create the section. Check that it does not already exist.",
      error.code,
    );
  }

  revalidateAcademics();

  return successState("Section created.");
}

export async function updateSectionAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = sectionSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing section reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase
    .from("sections")
    .update({ ...nullify(parsed.data), name: parsed.data.name.toUpperCase() })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError("Could not update the section.", error.code);
  }

  revalidateAcademics();

  return successState("Section updated.");
}

export async function deleteSectionAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing section reference.");
  }

  const { error } = await client.supabase
    .from("sections")
    .delete()
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError(
      "This section still has students enrolled. Move them first.",
      error.code,
    );
  }

  revalidateAcademics();

  return successState("Section removed.");
}

/* ---------------------------------- Subjects ---------------------------------- */

export async function createSubjectAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const parsed = subjectSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase.from("subjects").insert({
    ...nullify(parsed.data),
    code: parsed.data.code.toUpperCase(),
    school_id: client.schoolId,
  });

  if (error) {
    return databaseError(
      "Could not create the subject. The code or name may already exist.",
      error.code,
    );
  }

  revalidateAcademics();

  return successState("Subject created.");
}

export async function updateSubjectAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = subjectSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing subject reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await client.supabase
    .from("subjects")
    .update({ ...nullify(parsed.data), code: parsed.data.code.toUpperCase() })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError("Could not update the subject.", error.code);
  }

  revalidateAcademics();

  return successState("Subject updated.");
}

export async function deleteSubjectAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireManager();

  if (!client) {
    return errorState(NO_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing subject reference.");
  }

  const { error } = await client.supabase
    .from("subjects")
    .delete()
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    return databaseError("Could not remove the subject.", error.code);
  }

  revalidateAcademics();

  return successState("Subject removed.");
}
