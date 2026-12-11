import { z } from "zod";

import type { StudyMaterialType } from "@/types/database";

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(max).optional(),
  );

const optionalUuid = (message: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().uuid(message).optional(),
  );

export const STUDY_MATERIAL_TYPES = [
  "document",
  "video",
  "link",
  "note",
] as const satisfies readonly StudyMaterialType[];

export const STUDY_MATERIAL_TYPE_LABELS: Record<StudyMaterialType, string> = {
  document: "Document",
  video: "Video",
  link: "Web link",
  note: "Written note",
};

export const STUDY_MATERIAL_TYPE_HINTS: Record<StudyMaterialType, string> = {
  document: "Upload a PDF, slide deck, worksheet or image.",
  video: "Upload a short MP4, WebM or MOV clip.",
  link: "Paste a web address students should open.",
  note: "Write instructions or a short summary here.",
};

export const studyMaterialSchema = z
  .object({
    academic_year_id: z.string().uuid("Choose an academic year"),
    class_id: z.string().uuid("Choose a class"),
    section_id: optionalUuid("Choose a valid section"),
    subject_id: optionalUuid("Choose a valid subject"),
    material_type: z.enum(STUDY_MATERIAL_TYPES),
    title: z
      .string()
      .trim()
      .min(3, "Give the material a short, clear title")
      .max(160, "Keep the title under 160 characters"),
    description: optionalText(2000),
    external_url: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z
        .string()
        .trim()
        .max(500, "Keep the link under 500 characters")
        .regex(
          /^https?:\/\/[^\s]+$/i,
          "Use a full web address that starts with http:// or https://",
        )
        .optional(),
    ),
    publish: z.preprocess(
      (value) => value === "on" || value === "true" || value === true,
      z.boolean(),
    ),
  })
  .superRefine((values, context) => {
    if (values.material_type === "link" && !values.external_url) {
      context.addIssue({
        code: "custom",
        path: ["external_url"],
        message: "Add the web address students should open",
      });
    }

    if (values.material_type === "note" && !values.description) {
      context.addIssue({
        code: "custom",
        path: ["description"],
        message: "Write the note students should read",
      });
    }

    if (
      (values.material_type === "document" ||
        values.material_type === "video") &&
      values.external_url
    ) {
      context.addIssue({
        code: "custom",
        path: ["external_url"],
        message: "Upload a file instead of adding a web address",
      });
    }
  });

export type StudyMaterialInput = z.infer<typeof studyMaterialSchema>;

export const studyMaterialFiltersSchema = z.object({
  academic_year_id: optionalUuid("Choose a valid academic year"),
  class_id: optionalUuid("Choose a valid class"),
  section_id: optionalUuid("Choose a valid section"),
  subject_id: optionalUuid("Choose a valid subject"),
  search: optionalText(80),
});

export type StudyMaterialFilters = z.infer<typeof studyMaterialFiltersSchema>;

export function parseStudyMaterialFilters(
  params: Record<string, string | string[] | undefined>,
): StudyMaterialFilters {
  const first = (key: string) => {
    const value = params[key];
    const entry = Array.isArray(value) ? value[0] : value;
    const trimmed = entry?.trim();
    return trimmed ? trimmed : undefined;
  };

  const parsed = studyMaterialFiltersSchema.safeParse({
    academic_year_id: first("academic_year_id"),
    class_id: first("class_id"),
    section_id: first("section_id"),
    subject_id: first("subject_id"),
    search: first("search"),
  });

  return parsed.success ? parsed.data : {};
}
