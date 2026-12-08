"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  ALLOWED_DOCUMENT_TYPES,
  MAX_DOCUMENT_BYTES,
  documentMetadataSchema,
  guardianSchema,
  studentSchema,
} from "@/features/students/schemas/student";
import {
  getCurrentAcademicYearId,
} from "@/features/students/server/queries";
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
import { createSupabaseStorageProvider } from "@/lib/storage";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const PATHS = {
  administratorList: "/dashboard/administrator/students",
  teacherList: "/dashboard/teacher/students",
} as const;

const NO_MANAGE_PERMISSION =
  "You do not have permission to manage student records.";
const NO_DOCUMENT_PERMISSION =
  "You do not have permission to manage student documents.";

function databaseError(message: string, code?: string): FormState {
  if (code === "23505") {
    return {
      status: "error",
      message: "That value already exists. Check the admission number.",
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

function revalidateStudents(studentId?: string) {
  revalidatePath(PATHS.administratorList);
  revalidatePath(PATHS.teacherList);

  if (studentId) {
    revalidatePath(`${PATHS.administratorList}/${studentId}`);
    revalidatePath(`${PATHS.teacherList}/${studentId}`);
  }
}

async function requireStudentManager() {
  const client = await getSchoolClient();

  if (!rolesCan(client.context.dashboardRoles, "students.manage")) {
    return null;
  }

  return client;
}

async function requireDocumentManager() {
  const client = await getSchoolClient();

  if (!rolesCan(client.context.dashboardRoles, "students.documents")) {
    return null;
  }

  return client;
}

async function syncCurrentEnrollment(
  supabase: SupabaseClient<Database>,
  values: {
    schoolId: string;
    studentId: string;
    classId: string | null;
    sectionId: string | null;
    admissionDate: string;
  },
): Promise<void> {
  const yearId = await getCurrentAcademicYearId(supabase, values.schoolId);

  if (!yearId) {
    return;
  }

  if (!values.classId) {
    const { error } = await supabase
      .from("student_enrollments")
      .delete()
      .eq("school_id", values.schoolId)
      .eq("student_id", values.studentId)
      .eq("academic_year_id", yearId);

    if (error) {
      console.error("[students] Could not clear enrollment", error.code);
    }

    return;
  }

  const { error } = await supabase.from("student_enrollments").upsert(
    {
      school_id: values.schoolId,
      student_id: values.studentId,
      academic_year_id: yearId,
      class_id: values.classId,
      section_id: values.sectionId,
      status: "enrolled",
      start_date: values.admissionDate,
      notes: "Current placement",
    },
    { onConflict: "student_id,academic_year_id" },
  );

  if (error) {
    console.error("[students] Could not sync enrollment", error.code);
  }
}

export async function createStudentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStudentManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const parsed = studentSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  // Writes run through the privileged server client so the tenant check and
  // the school membership guard above stay authoritative.
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("students")
    .insert({
      ...nullify(parsed.data),
      school_id: client.schoolId,
      admission_number: parsed.data.admission_number.toUpperCase(),
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error(
      "[students] Create student failed",
      error?.code,
      error?.message,
      error?.details,
    );
    return databaseError(
      "Could not create the student. Check the admission number.",
      error?.code,
    );
  }

  await syncCurrentEnrollment(supabase, {
    schoolId: client.schoolId,
    studentId: data.id,
    classId: parsed.data.class_id ?? null,
    sectionId: parsed.data.section_id ?? null,
    admissionDate: parsed.data.admission_date,
  });

  revalidateStudents(data.id);

  redirect(`${PATHS.administratorList}/${data.id}`);
}

export async function updateStudentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStudentManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");
  const parsed = studentSchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing student reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("students")
    .update({
      ...nullify(parsed.data),
      admission_number: parsed.data.admission_number.toUpperCase(),
    })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[students] Update student failed", error.code);
    return databaseError("Could not update the student.", error.code);
  }

  await syncCurrentEnrollment(supabase, {
    schoolId: client.schoolId,
    studentId: id,
    classId: parsed.data.class_id ?? null,
    sectionId: parsed.data.section_id ?? null,
    admissionDate: parsed.data.admission_date,
  });

  revalidateStudents(id);

  return successState("Student profile updated.");
}

export async function archiveStudentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStudentManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return errorState("Missing student reference.");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("students")
    .update({
      deleted_at: new Date().toISOString(),
      status: "withdrawn",
    })
    .eq("id", id)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[students] Archive student failed", error.code);
    return databaseError("Could not archive the student.", error.code);
  }

  revalidateStudents(id);
  redirect(PATHS.administratorList);
}

export async function addGuardianAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStudentManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const studentId = String(formData.get("student_id") ?? "");
  const parsed = guardianSchema.safeParse(formValues(formData));

  if (!studentId) {
    return errorState("Missing student reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { data: student, error: studentError } = await client.supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (studentError || !student) {
    return errorState("That student could not be found.");
  }

  const {
    relationship,
    is_primary,
    is_emergency_contact,
    ...guardianValues
  } = parsed.data;

  const { data: guardian, error: guardianError } = await createAdminClient()
    .from("guardians")
    .insert({
      ...nullify(guardianValues),
      school_id: client.schoolId,
    })
    .select("id")
    .single();

  if (guardianError || !guardian) {
    console.error("[students] Create guardian failed", guardianError?.code);
    return databaseError("Could not save the guardian.", guardianError?.code);
  }

  if (is_primary) {
    const { error: clearError } = await createAdminClient()
      .from("student_guardians")
      .update({ is_primary: false })
      .eq("school_id", client.schoolId)
      .eq("student_id", studentId)
      .eq("is_primary", true);

    if (clearError) {
      console.error("[students] Clear primary guardian failed", clearError.code);
    }
  }

  const { error: linkError } = await createAdminClient()
    .from("student_guardians")
    .insert({
      school_id: client.schoolId,
      student_id: studentId,
      guardian_id: guardian.id,
      relationship,
      is_primary,
      is_emergency_contact,
    });

  if (linkError) {
    console.error("[students] Link guardian failed", linkError.code);

    if (linkError.code === "23505") {
      return errorState("That guardian is already linked to this student.");
    }

    return databaseError("Could not link the guardian.", linkError.code);
  }

  revalidateStudents(studentId);

  return successState("Guardian linked.");
}

export async function removeGuardianAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireStudentManager();

  if (!client) {
    return errorState(NO_MANAGE_PERMISSION);
  }

  const linkId = String(formData.get("link_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");

  if (!linkId || !studentId) {
    return errorState("Missing guardian reference.");
  }

  const { error } = await createAdminClient()
    .from("student_guardians")
    .delete()
    .eq("id", linkId)
    .eq("student_id", studentId)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[students] Remove guardian link failed", error.code);
    return databaseError("Could not remove the guardian link.", error.code);
  }

  revalidateStudents(studentId);

  return successState("Guardian link removed.");
}

export async function uploadDocumentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireDocumentManager();

  if (!client) {
    return errorState(NO_DOCUMENT_PERMISSION);
  }

  const studentId = String(formData.get("student_id") ?? "");
  const parsed = documentMetadataSchema.safeParse(formValues(formData));
  const file = formData.get("file");

  if (!studentId) {
    return errorState("Missing student reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  if (!(file instanceof File) || file.size === 0) {
    return errorState("Choose a file to upload.");
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return errorState("Documents must be 25 MB or smaller.");
  }

  if (
    !ALLOWED_DOCUMENT_TYPES.includes(
      file.type as (typeof ALLOWED_DOCUMENT_TYPES)[number],
    )
  ) {
    return errorState("Upload a PDF, PNG, JPEG or WebP file.");
  }

  const { data: student, error: studentError } = await client.supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (studentError || !student) {
    return errorState("That student could not be found.");
  }

  const safeName = file.name
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .slice(-80);
  const storagePath = `${client.schoolId}/${studentId}/${crypto.randomUUID()}-${safeName}`;
  const storage = createSupabaseStorageProvider(createAdminClient());

  try {
    await storage.upload({
      bucket: "student-documents",
      path: storagePath,
      file,
      contentType: file.type,
    });
  } catch (uploadError) {
    console.error(
      "[students] Document upload failed",
      uploadError instanceof Error ? uploadError.message : "unknown",
    );
    return errorState("Could not upload the file. Try again.");
  }

  const { error: insertError } = await createAdminClient()
    .from("student_documents")
    .insert({
      school_id: client.schoolId,
      student_id: studentId,
      title: parsed.data.title,
      document_type: parsed.data.document_type,
      storage_path: storagePath,
      file_name: file.name.slice(0, 160),
      mime_type: file.type,
      size_bytes: file.size,
      uploaded_by: client.context.user.id,
    });

  if (insertError) {
    console.error("[students] Save document failed", insertError.code);

    try {
      await storage.remove("student-documents", [storagePath]);
    } catch (cleanupError) {
      console.error(
        "[students] Could not clean up orphaned document",
        cleanupError instanceof Error ? cleanupError.message : "unknown",
      );
    }

    return databaseError("Could not save the document record.", insertError.code);
  }

  revalidateStudents(studentId);

  return successState("Document uploaded.");
}

export async function deleteDocumentAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireDocumentManager();

  if (!client) {
    return errorState(NO_DOCUMENT_PERMISSION);
  }

  const documentId = String(formData.get("document_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");

  if (!documentId || !studentId) {
    return errorState("Missing document reference.");
  }

  const { data: document, error: documentError } = await createAdminClient()
    .from("student_documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("student_id", studentId)
    .eq("school_id", client.schoolId)
    .maybeSingle();

  if (documentError || !document) {
    return errorState("That document could not be found.");
  }

  const storage = createSupabaseStorageProvider(createAdminClient());

  try {
    await storage.remove("student-documents", [document.storage_path]);
  } catch (removeError) {
    console.error(
      "[students] Could not remove document object",
      removeError instanceof Error ? removeError.message : "unknown",
    );
    return errorState("Could not remove the stored file. Try again.");
  }

  const { error } = await createAdminClient()
    .from("student_documents")
    .delete()
    .eq("id", documentId)
    .eq("student_id", studentId)
    .eq("school_id", client.schoolId);

  if (error) {
    console.error("[students] Delete document failed", error.code);
    return databaseError("Could not remove the document record.", error.code);
  }

  revalidateStudents(studentId);

  return successState("Document removed.");
}
