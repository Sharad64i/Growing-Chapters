import { z } from "zod";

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

export const homeworkSchema = z.object({
  academic_year_id: z.string().uuid("Choose an academic year"),
  class_id: z.string().uuid("Choose a class"),
  section_id: optionalUuid("Choose a valid section"),
  subject_id: optionalUuid("Choose a valid subject"),
  title: z
    .string()
    .trim()
    .min(3, "Give the homework a short, clear title")
    .max(160, "Keep the title under 160 characters"),
  description: z
    .string()
    .trim()
    .min(5, "Describe what students need to do")
    .max(5000, "Keep the instructions under 5000 characters"),
  due_at: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), "Choose a valid due date")
      .optional(),
  ),
  publish: z.preprocess(
    (value) => value === "on" || value === "true" || value === true,
    z.boolean(),
  ),
});

export type HomeworkInput = z.infer<typeof homeworkSchema>;

export const homeworkFiltersSchema = z.object({
  academic_year_id: optionalUuid("Choose a valid academic year"),
  class_id: optionalUuid("Choose a valid class"),
  section_id: optionalUuid("Choose a valid section"),
  subject_id: optionalUuid("Choose a valid subject"),
  search: optionalText(80),
});

export type HomeworkFilters = z.infer<typeof homeworkFiltersSchema>;

export function parseHomeworkFilters(
  params: Record<string, string | string[] | undefined>,
): HomeworkFilters {
  const first = (key: string) => {
    const value = params[key];
    const entry = Array.isArray(value) ? value[0] : value;
    const trimmed = entry?.trim();
    return trimmed ? trimmed : undefined;
  };

  const parsed = homeworkFiltersSchema.safeParse({
    academic_year_id: first("academic_year_id"),
    class_id: first("class_id"),
    section_id: first("section_id"),
    subject_id: first("subject_id"),
    search: first("search"),
  });

  return parsed.success ? parsed.data : {};
}

export const homeworkSubmissionSchema = z.object({
  content: optionalText(10000),
});

export type HomeworkSubmissionInput = z.infer<typeof homeworkSubmissionSchema>;

export const submissionReviewSchema = z.object({
  feedback: z
    .string()
    .trim()
    .min(1, "Add a short comment for the student")
    .max(2000, "Keep the feedback under 2000 characters"),
});

export type SubmissionReviewInput = z.infer<typeof submissionReviewSchema>;
