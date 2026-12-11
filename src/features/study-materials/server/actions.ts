"use server";

import { revalidatePath } from "next/cache";

import { studyMaterialSchema } from "@/features/study-materials/schemas/study-material";
import {
  errorState,
  formValues,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";
import {
  buildStoragePath,
  describeUpload,
  isAllowedMimeType,
  MAX_UPLOAD_BYTES,
} from "@/lib/files";
import { createSupabaseStorageProvider } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StudyMaterialRow } from "@/types/database";

const PATHS = {
  administrator: "/dashboard/administrator/study-materials",
  teacher: "/dashboard/teacher/study-materials",
  student: "/dashboard/student/study-materials",
  parent: "/dashboard/parent/study-materials",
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

function revalidateStudyMaterials() {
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
    console.error("[study-materials] Teacher lookup failed", error.code);
  }

  return {
    ...client,
    isManager,
    teacherId: teacherId ?? null,
  };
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

function validateUpload(
  file: File,
  kind: "document" | "video",
): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Files must be 25 MB or smaller.";
  }

  if (!isAllowedMimeType(kind, file.type)) {
    return kind === "video"
      ? "Upload an MP4, WebM or MOV video."
      : "Upload a PDF, Word, PowerPoint, Excel, text or image file.";
  }

  return null;
}

async function removeExistingFile(
  client: Awaited<ReturnType<typeof requireAuthor>>,
  path: string | null,
) {
  if (!client || !path) return;

  try {
    await adminStorage().remove(LEARNING_RESOURCES_BUCKET, [path]);
  } catch (error) {
    console.error("[study-materials] Could not remove old file", error);
  }
}

export async function saveStudyMaterialAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAuthor();

  if (!client) {
    return errorState("You do not have permission to publish study material.");
  }

  const parsed = studyMaterialSchema.safeParse(formValues(formData));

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

  const materialId = String(formData.get("id") ?? "").trim();
  const upload = readUpload(formData);
  const needsUpload =
    values.material_type === "document" || values.material_type === "video";
  const fileUpload = needsUpload ? upload : null;

  if (needsUpload && !upload) {
    if (!materialId) {
      return errorState(
        values.material_type === "video"
          ? "Choose a video file to upload."
          : "Choose a document to upload.",
      );
    }

    // Editing an existing upload keeps the current file unless a new one is
    // chosen; check that the material already has one below.
  }

  if (fileUpload) {
    const uploadError = validateUpload(
      fileUpload,
      values.material_type === "video" ? "video" : "document",
    );
    if (uploadError) return errorState(uploadError);
  }

  if (!materialId) {
    if (!client.isManager && !client.teacherId) {
      return errorState("Link a teacher profile to your account before publishing material.");
    }

    const path = fileUpload
      ? buildStoragePath(
          [
            client.schoolId,
            "study-materials",
            values.academic_year_id,
            values.class_id,
          ],
          fileUpload.name,
        )
      : null;

    if (fileUpload && path) {
      try {
        await uploadFile(path, fileUpload);
      } catch (error) {
        console.error("[study-materials] Upload failed", error);
        return errorState("The file could not be uploaded. Try again.");
      }
    }

    const descriptor = fileUpload && path ? describeUpload(fileUpload, path) : null;

    const { error } = await client.supabase.from("study_materials").insert({
      school_id: client.schoolId,
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: section.sectionId,
      subject_id: values.subject_id ?? null,
      teacher_id: client.teacherId,
      title: values.title,
      description: values.description ?? null,
      material_type: values.material_type,
      storage_path: descriptor?.path ?? null,
      file_name: descriptor?.fileName ?? null,
      file_size: descriptor?.fileSize ?? null,
      mime_type: descriptor?.mimeType ?? null,
      external_url: values.external_url ?? null,
      published_at: values.publish ? new Date().toISOString() : null,
      created_by: client.context.user.id,
      updated_by: client.context.user.id,
    });

    if (error) {
      if (descriptor) {
        await removeExistingFile(client, descriptor.path);
      }

      console.error("[study-materials] Create failed", error.code);

      return errorState(
        error.code === "23503"
          ? "One of the selected references is not available in this school."
          : error.code === "42501"
            ? "You can only publish material for classes you teach."
            : "Could not publish the study material.",
      );
    }

    revalidateStudyMaterials();
    return successState("Study material published.");
  }

  const { data: existing, error: fetchError } = await client.supabase
    .from("study_materials")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", materialId)
    .maybeSingle();

  if (fetchError || !existing) {
    return errorState("That study material could not be found.");
  }

  if (!(await canManageMaterial(client, existing))) {
    return errorState("You do not have permission to edit this study material.");
  }

  if (needsUpload && !upload && !existing.storage_path) {
    return errorState(
      values.material_type === "video"
        ? "Choose a video file to upload."
        : "Choose a document to upload.",
    );
  }

  const newPath = fileUpload
    ? buildStoragePath(
        [
          client.schoolId,
          "study-materials",
          values.academic_year_id,
          values.class_id,
        ],
        fileUpload.name,
      )
    : null;

  if (fileUpload && newPath) {
    try {
      await uploadFile(newPath, fileUpload);
    } catch (error) {
      console.error("[study-materials] Upload failed", error);
      return errorState("The file could not be uploaded. Try again.");
    }
  }

  const descriptor = fileUpload && newPath ? describeUpload(fileUpload, newPath) : null;
  const keepsExistingFile = needsUpload && !descriptor && existing.storage_path;

  const { error } = await client.supabase
    .from("study_materials")
    .update({
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: section.sectionId,
      subject_id: values.subject_id ?? null,
      title: values.title,
      description: values.description ?? null,
      material_type: values.material_type,
      storage_path: descriptor
        ? descriptor.path
        : keepsExistingFile
          ? existing.storage_path
          : null,
      file_name: descriptor
        ? descriptor.fileName
        : keepsExistingFile
          ? existing.file_name
          : null,
      file_size: descriptor
        ? descriptor.fileSize
        : keepsExistingFile
          ? existing.file_size
          : null,
      mime_type: descriptor
        ? descriptor.mimeType
        : keepsExistingFile
          ? existing.mime_type
          : null,
      external_url: values.external_url ?? null,
      published_at: values.publish
        ? (existing.published_at ?? new Date().toISOString())
        : null,
      updated_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", materialId);

  if (error) {
    if (descriptor) {
      await removeExistingFile(client, descriptor.path);
    }

    console.error("[study-materials] Update failed", error.code);

    return errorState(
      error.code === "23503"
        ? "One of the selected references is not available in this school."
        : error.code === "42501"
          ? "You can only publish material for classes you teach."
          : "Could not update the study material.",
    );
  }

  if (
    existing.storage_path &&
    existing.storage_path !== (descriptor?.path ?? existing.storage_path)
  ) {
    await removeExistingFile(client, existing.storage_path);
  } else if (existing.storage_path && !keepsExistingFile) {
    await removeExistingFile(client, existing.storage_path);
  }

  revalidateStudyMaterials();
  return successState("Study material updated.");
}

export async function deleteStudyMaterialAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAuthor();

  if (!client) {
    return errorState("You do not have permission to delete study material.");
  }

  const materialId = String(formData.get("id") ?? "").trim();

  if (!materialId) {
    return errorState("Missing study material reference.");
  }

  const { data: existing } = await client.supabase
    .from("study_materials")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", materialId)
    .maybeSingle();

  if (!existing) {
    return errorState("That study material could not be found.");
  }

  if (!(await canManageMaterial(client, existing))) {
    return errorState("You do not have permission to delete this study material.");
  }

  const { error } = await client.supabase
    .from("study_materials")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", materialId);

  if (error) {
    console.error("[study-materials] Delete failed", error.code);
    return errorState("Could not delete the study material.");
  }

  await removeExistingFile(client, existing.storage_path);

  revalidateStudyMaterials();
  return successState("Study material deleted.");
}

async function canManageMaterial(
  client: NonNullable<Awaited<ReturnType<typeof requireAuthor>>>,
  material: StudyMaterialRow,
): Promise<boolean> {
  if (client.isManager) return true;

  return Boolean(
    client.teacherId && material.teacher_id === client.teacherId,
  );
}
