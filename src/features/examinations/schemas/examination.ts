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

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format");

const timeField = z
  .string()
  .trim()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
    "Use a time in HH:MM or HH:MM:SS format",
  );

const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

export const EXAM_TYPES = [
  "unit",
  "monthly",
  "half_yearly",
  "pre_board",
  "practical",
  "annual",
  "other",
] as const;

export type ExamTypeInput = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamTypeInput, string> = {
  unit: "Unit test",
  monthly: "Monthly test",
  half_yearly: "Half-yearly",
  pre_board: "Pre-board",
  practical: "Practical",
  annual: "Annual",
  other: "Other",
};

export const examSchema = z
  .object({
    academic_year_id: z.string().uuid("Choose an academic year"),
    name: z
      .string()
      .trim()
      .min(3, "Give the exam a clear name")
      .max(160, "Keep the name under 160 characters"),
    exam_type: z.enum(EXAM_TYPES),
    description: optionalText(2000),
    starts_on: isoDate,
    ends_on: isoDate,
    publish: checkbox,
  })
  .superRefine((values, context) => {
    if (values.ends_on < values.starts_on) {
      context.addIssue({
        code: "custom",
        path: ["ends_on"],
        message: "The end date must be on or after the start date.",
      });
    }
  });

export type ExamInput = z.infer<typeof examSchema>;

export const examScheduleSchema = z
  .object({
    class_id: z.string().uuid("Choose a class"),
    section_id: optionalUuid("Choose a valid section"),
    subject_id: z.string().uuid("Choose a subject"),
    exam_date: isoDate,
    start_time: timeField,
    end_time: timeField,
    room: optionalText(40),
    max_marks: z.coerce
      .number({ error: "Enter the maximum marks" })
      .min(0.01, "Maximum marks must be greater than zero")
      .max(1000, "Maximum marks cannot exceed 1000"),
    passing_marks: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.coerce
        .number({ error: "Enter valid passing marks" })
        .min(0, "Passing marks cannot be negative")
        .max(1000, "Passing marks cannot exceed 1000")
        .optional(),
    ),
  })
  .superRefine((values, context) => {
    if (values.end_time <= values.start_time) {
      context.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "End time must be later than start time.",
      });
    }

    if (
      values.passing_marks !== undefined &&
      values.passing_marks > values.max_marks
    ) {
      context.addIssue({
        code: "custom",
        path: ["passing_marks"],
        message: "Passing marks cannot be higher than the maximum marks.",
      });
    }
  });

export type ExamScheduleInput = z.infer<typeof examScheduleSchema>;

export function examDateInRange(
  examDate: string,
  startsOn: string,
  endsOn: string,
): boolean {
  return examDate >= startsOn && examDate <= endsOn;
}
