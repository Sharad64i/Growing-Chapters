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

/**
 * Evaluation categories available to staff. `behaviour` exists on the legacy
 * table but confidential behaviour/wellbeing notes are deferred to Goal 16, so
 * it is intentionally not offered here.
 */
export const evaluationCategories = [
  "academic",
  "general",
  "attendance",
  "report",
] as const;

export type EvaluationCategory = (typeof evaluationCategories)[number];

export const evaluationCategoryLabels: Record<EvaluationCategory, string> = {
  academic: "Academic progress",
  general: "General",
  attendance: "Attendance",
  report: "Term report",
};

export const evaluationSchema = z.object({
  student_id: z.string().uuid("Choose a student"),
  category: z.enum(evaluationCategories),
  title: z
    .string()
    .trim()
    .min(3, "Give the evaluation a short, clear title")
    .max(140, "Keep the title under 140 characters"),
  body: z
    .string()
    .trim()
    .min(10, "Write at least a sentence of feedback")
    .max(4000, "Keep the feedback under 4000 characters"),
  visible_to_parent: z.preprocess(
    (value) => value === "on" || value === "true" || value === true,
    z.boolean(),
  ),
});

export type EvaluationInput = z.infer<typeof evaluationSchema>;

export const evaluationFiltersSchema = z.object({
  class_id: optionalUuid("Choose a valid class"),
  section_id: optionalUuid("Choose a valid section"),
  category: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.enum([...evaluationCategories, "behaviour"]).optional(),
  ),
  search: optionalText(80),
});

export type EvaluationFilters = z.infer<typeof evaluationFiltersSchema>;

export function parseEvaluationFilters(
  params: Record<string, string | string[] | undefined>,
): EvaluationFilters {
  const first = (key: string) => {
    const value = params[key];
    const entry = Array.isArray(value) ? value[0] : value;
    const trimmed = entry?.trim();
    return trimmed ? trimmed : undefined;
  };

  const parsed = evaluationFiltersSchema.safeParse({
    class_id: first("class_id"),
    section_id: first("section_id"),
    category: first("category"),
    search: first("search"),
  });

  return parsed.success ? parsed.data : {};
}
