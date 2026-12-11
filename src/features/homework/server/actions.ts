"use server";

import { revalidatePath } from "next/cache";

import {
  homeworkSchema,
  homeworkSubmissionSchema,
  submissionReviewSchema,
} from "@/features/homework/schemas/homework";
import {
  errorState,
  formValues,
  successState,
  type FormState,
} from "@/lib/form-state";
import {
  buildStoragePath,
  describeUpload,
  isAllowedMimeType,
  MAX_UPLOAD_BYTES,
} from "@/lib/files";
import { getSchoolClient } from "@/lib/school-context";
import { createSupabaseStorageProvider } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HomeworkRow } from "@/types/database";

const PATHS = {
  administrator: "/dashboard/administrator/homework",
  teacher: "/dashboard/teacher/homework",
  student: "/dashboard/student/homework",
  parent: "/dashboard/parent/homework",
} as const;

const LEARNING_RESOURCES_BUCKET = "learning-resources" as const;

function adminStorage() {
  return createSupabaseStorageProvider(createAdminClient());
}

async function uploadFile(path: string, file: File) {
  await adminStorage().upload({
    bucket: LEARNING_RESOURCES_BUCKET,
    path,
    file,
    contentType: file.type || "application/octet-stream",
  });
}

async function removeFile(path: string | null) {
  if (!path) return;

  try {
    await adminStorage().remove(LEARNING_RESOURCES_BUCKET, [path]);
  } catch (error) {
    console.error("[homework] Could not remove file", error);
  }
}

function revalidateHomework() {
  for (const path of Object.values(PATHS)) {
    revalidatePath(path);
  }
}

async function requireAuthor() {
  const client = await getSchoolClient();
  const isManager = client.context.dashboardRoles.includes("administrator");
  const isTeacher = client.context.dashboardRoles.includes("teacher");

  if (!isManager && !isTeacher) return null;

  const { data: teacherId, error } = await client.supabase.rpc(
    "current_teacher_id",
    { target_school_id: client.schoolId },
  );

  if (error) {
    console.error("[homework] Teacher lookup failed", error.code);
  }

  return { ...client, isManager, teacherId: teacherId ?? null };
}

async function resolveSection(
  client: NonNullable<Awaited<ReturnType<typeof requireAuthor>>>,
  input: { classId: string; yearId: string; sectionId?: string },
) {
  if (!input.sectionId) return { sectionId: null as string | null };

  const { data } = await client.supabase
    .from("sections")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("id", input.sectionId)
    .eq("class_id", input.classId)
    .eq("academic_year_id", input.yearId)
    .maybeSingle();

  return data ? { sectionId: data.id } : { error: true as const };
}

function readUpload(formData: FormData): File | null {
  const value = formData.get("file");

  if (typeof File !== "undefined" && value instanceof File && value.size > 0) {
    return value;
  }

  return null;
}

function validateUpload(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Files must be 25 MB or smaller.";
  }

  if (!isAllowedMimeType("document", file.type)) {
    return "Upload a PDF, Word, PowerPoint, Excel, text or image file.";
  }

  return null;
}

function toIso(value: string | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}

async function canManageHomework(
  client: NonNullable<Awaited<ReturnType<typeof requireAuthor>>>,
  homework: HomeworkRow,
): Promise<boolean> {
  if (client.isManager) return true;

  return Boolean(client.teacherId && homework.teacher_id === client.teacherId);
}

export async function saveHomeworkAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAuthor();

  if (!client) {
    return errorState("You do not have permission to set homework.");
  }

  const parsed = homeworkSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;
  const section = await resolveSection(client, {
    classId: values.class_id,
    yearId: values.academic_year_id,
    sectionId: values.section_id,
  });

  if ("error" in section) {
    return errorState("That section does not belong to the selected class and academic year.");
  }

  const homeworkId = String(formData.get("id") ?? "").trim();
  const upload = readUpload(formData);

  if (upload) {
    const uploadError = validateUpload(upload);
    if (uploadError) return errorState(uploadError);
  }

  const dueAt = toIso(values.due_at);

  if (!homeworkId) {
    if (!client.isManager && !client.teacherId) {
      return errorState("Link a teacher profile to your account before setting homework.");
    }

    const path = upload
      ? buildStoragePath(
          [
            client.schoolId,
            "homeworks",
            values.academic_year_id,
            values.class_id,
          ],
          upload.name,
        )
      : null;

    if (upload && path) {
      try {
        await uploadFile(path, upload);
      } catch (error) {
        console.error("[homework] Upload failed", error);
        return errorState("The attachment could not be uploaded. Try again.");
      }
    }

    const descriptor = upload && path ? describeUpload(upload, path) : null;

    const { error } = await client.supabase.from("homeworks").insert({
      school_id: client.schoolId,
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: section.sectionId,
      subject_id: values.subject_id ?? null,
      teacher_id: client.teacherId,
      title: values.title,
      description: values.description,
      due_at: dueAt,
      attachment_path: descriptor?.path ?? null,
      attachment_name: descriptor?.fileName ?? null,
      attachment_size: descriptor?.fileSize ?? null,
      attachment_mime: descriptor?.mimeType ?? null,
      published_at: values.publish ? new Date().toISOString() : null,
      created_by: client.context.user.id,
      updated_by: client.context.user.id,
    });

    if (error) {
      await removeFile(descriptor?.path ?? null);
      console.error("[homework] Create failed", error.code);

      return errorState(
        error.code === "23503"
          ? "One of the selected references is not available in this school."
          : error.code === "42501"
            ? "You can only set homework for classes you teach."
            : "Could not save the homework.",
      );
    }

    revalidateHomework();
    return successState("Homework saved.");
  }

  const { data: existing } = await client.supabase
    .from("homeworks")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", homeworkId)
    .maybeSingle();

  if (!existing) {
    return errorState("That homework could not be found.");
  }

  if (!(await canManageHomework(client, existing))) {
    return errorState("You do not have permission to edit this homework.");
  }

  const newPath = upload
    ? buildStoragePath(
        [
          client.schoolId,
          "homeworks",
          values.academic_year_id,
          values.class_id,
        ],
        upload.name,
      )
    : null;

  if (upload && newPath) {
    try {
      await uploadFile(newPath, upload);
    } catch (error) {
      console.error("[homework] Upload failed", error);
      return errorState("The attachment could not be uploaded. Try again.");
    }
  }

  const descriptor = upload && newPath ? describeUpload(upload, newPath) : null;

  const { error } = await client.supabase
    .from("homeworks")
    .update({
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: section.sectionId,
      subject_id: values.subject_id ?? null,
      title: values.title,
      description: values.description,
      due_at: dueAt,
      attachment_path: descriptor?.path ?? existing.attachment_path,
      attachment_name: descriptor?.fileName ?? existing.attachment_name,
      attachment_size: descriptor?.fileSize ?? existing.attachment_size,
      attachment_mime: descriptor?.mimeType ?? existing.attachment_mime,
      published_at: values.publish
        ? (existing.published_at ?? new Date().toISOString())
        : null,
      updated_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", homeworkId);

  if (error) {
    await removeFile(descriptor?.path ?? null);
    console.error("[homework] Update failed", error.code);

    return errorState(
      error.code === "23503"
        ? "One of the selected references is not available in this school."
        : error.code === "42501"
          ? "You can only set homework for classes you teach."
          : "Could not update the homework.",
    );
  }

  if (descriptor && existing.attachment_path && existing.attachment_path !== descriptor.path) {
    await removeFile(existing.attachment_path);
  }

  revalidateHomework();
  return successState("Homework updated.");
}

export async function deleteHomeworkAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAuthor();

  if (!client) {
    return errorState("You do not have permission to delete homework.");
  }

  const homeworkId = String(formData.get("id") ?? "").trim();

  if (!homeworkId) {
    return errorState("Missing homework reference.");
  }

  const { data: existing } = await client.supabase
    .from("homeworks")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", homeworkId)
    .maybeSingle();

  if (!existing) {
    return errorState("That homework could not be found.");
  }

  if (!(await canManageHomework(client, existing))) {
    return errorState("You do not have permission to delete this homework.");
  }

  const { data: submissionFiles } = await client.supabase
    .from("homework_submissions")
    .select("attachment_path")
    .eq("school_id", client.schoolId)
    .eq("homework_id", homeworkId);

  const { error } = await client.supabase
    .from("homeworks")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", homeworkId);

  if (error) {
    console.error("[homework] Delete failed", error.code);
    return errorState("Could not delete the homework.");
  }

  await removeFile(existing.attachment_path);

  for (const row of submissionFiles ?? []) {
    await removeFile(row.attachment_path);
  }

  revalidateHomework();
  return successState("Homework deleted.");
}

export async function submitHomeworkAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await getSchoolClient();

  if (!client.context.dashboardRoles.includes("student")) {
    return errorState("Only students can submit homework.");
  }

  const parsed = homeworkSubmissionSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const homeworkId = String(formData.get("homework_id") ?? "").trim();
  if (!homeworkId) {
    return errorState("Missing homework reference.");
  }

  const upload = readUpload(formData);

  if (upload) {
    const uploadError = validateUpload(upload);
    if (uploadError) return errorState(uploadError);
  }

  const { data: homework } = await client.supabase
    .from("homeworks")
    .select("id, published_at, academic_year_id")
    .eq("school_id", client.schoolId)
    .eq("id", homeworkId)
    .maybeSingle();

  if (!homework || homework.published_at === null) {
    return errorState("That homework is not available for submission.");
  }

  const { data: student } = await client.supabase
    .from("students")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .maybeSingle();

  if (!student) {
    return errorState("No student record is linked to your account.");
  }

  const { data: existing } = await client.supabase
    .from("homework_submissions")
    .select(
      "id, status, attachment_path, attachment_name, attachment_size, attachment_mime",
    )
    .eq("school_id", client.schoolId)
    .eq("homework_id", homeworkId)
    .eq("student_id", student.id)
    .maybeSingle();

  if (existing?.status === "reviewed") {
    return errorState(
      "This submission has already been reviewed. Ask your teacher to reopen it.",
    );
  }

  if (!parsed.data.content && !upload && !existing?.attachment_path) {
    return errorState("Write your answer or attach a file before submitting.");
  }

  const path = upload
    ? buildStoragePath(
        [client.schoolId, "homework-submissions", homeworkId],
        upload.name,
      )
    : null;

  if (upload && path) {
    try {
      await uploadFile(path, upload);
    } catch (error) {
      console.error("[homework] Submission upload failed", error);
      return errorState("The file could not be uploaded. Try again.");
    }
  }

  const descriptor = upload && path ? describeUpload(upload, path) : null;

  const payload = {
    content: parsed.data.content ?? null,
    attachment_path: descriptor?.path ?? existing?.attachment_path ?? null,
    attachment_name: descriptor?.fileName ?? existing?.attachment_name ?? null,
    attachment_size: descriptor?.fileSize ?? existing?.attachment_size ?? null,
    attachment_mime: descriptor?.mimeType ?? existing?.attachment_mime ?? null,
    submitted_at: new Date().toISOString(),
    status: "submitted" as const,
    reviewed_at: null,
    reviewed_by: null,
    feedback: null,
  };

  if (existing) {
    const { error } = await client.supabase
      .from("homework_submissions")
      .update(payload)
      .eq("school_id", client.schoolId)
      .eq("id", existing.id);

    if (error) {
      await removeFile(descriptor?.path ?? null);
      console.error("[homework] Submission update failed", error.code);
      return errorState(
        error.code === "42501"
          ? "This submission can no longer be edited."
          : "Could not submit the homework.",
      );
    }

    if (descriptor && existing.attachment_path && existing.attachment_path !== descriptor.path) {
      await removeFile(existing.attachment_path);
    }
  } else {
    const { error } = await client.supabase
      .from("homework_submissions")
      .insert({
        school_id: client.schoolId,
        homework_id: homeworkId,
        student_id: student.id,
        ...payload,
      });

    if (error) {
      await removeFile(descriptor?.path ?? null);
      console.error("[homework] Submission insert failed", error.code);
      return errorState(
        error.code === "23505"
          ? "You have already submitted this homework."
          : error.code === "42501"
            ? "You cannot submit this homework."
            : "Could not submit the homework.",
      );
    }
  }

  revalidatePath(`/dashboard/student/homework/${homeworkId}`);
  revalidateHomework();
  return successState("Homework submitted.");
}

export async function reviewSubmissionAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAuthor();

  if (!client) {
    return errorState("You do not have permission to review submissions.");
  }

  const parsed = submissionReviewSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const submissionId = String(formData.get("submission_id") ?? "").trim();
  const homeworkId = String(formData.get("homework_id") ?? "").trim();

  if (!submissionId) {
    return errorState("Missing submission reference.");
  }

  const { data: existing } = await client.supabase
    .from("homework_submissions")
    .select("id, homework_id")
    .eq("school_id", client.schoolId)
    .eq("id", submissionId)
    .maybeSingle();

  if (!existing) {
    return errorState("That submission could not be found.");
  }

  const { data: updated, error } = await client.supabase
    .from("homework_submissions")
    .update({
      status: "reviewed",
      feedback: parsed.data.feedback,
      reviewed_at: new Date().toISOString(),
      reviewed_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", submissionId)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    console.error("[homework] Review failed", error?.code ?? "no rows");
    return errorState("You do not have permission to review this submission.");
  }

  if (homeworkId) {
    revalidatePath(
      client.isManager
        ? `/dashboard/administrator/homework/${homeworkId}`
        : `/dashboard/teacher/homework/${homeworkId}`,
    );
  }

  revalidateHomework();
  return successState("Feedback saved.");
}
