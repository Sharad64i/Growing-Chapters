import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(max).optional(),
  );

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.coerce
      .number()
      .int("Enter a whole number")
      .min(min, `Must be at least ${min}`)
      .max(max, `Must be at most ${max}`)
      .optional(),
  );

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format");

export const ACADEMIC_YEAR_STATUSES = [
  "planned",
  "active",
  "completed",
  "archived",
] as const;

export const academicYearSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(4, "Give the year a name, for example 2026–27")
      .max(40, "Name is too long"),
    start_date: isoDate,
    end_date: isoDate,
    status: z.enum(ACADEMIC_YEAR_STATUSES),
    is_current: z.preprocess(
      (value) => value === "on" || value === "true" || value === true,
      z.boolean(),
    ),
  })
  .refine((values) => values.start_date < values.end_date, {
    message: "The end date must be after the start date",
    path: ["end_date"],
  });

export type AcademicYearInput = z.infer<typeof academicYearSchema>;

export const classSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Class name is required")
    .max(40, "Class name is too long"),
  level: z.coerce
    .number({ error: "Enter a class level" })
    .int("Class level must be a whole number")
    .min(1, "Class 1 is the lowest level")
    .max(12, "Class 12 is the highest level"),
  code: optionalText(20),
  campus_id: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().uuid("Choose a campus").optional(),
  ),
  description: optionalText(240),
});

export type ClassInput = z.infer<typeof classSchema>;

export const sectionSchema = z.object({
  class_id: z.string().uuid("Choose a class"),
  academic_year_id: z.string().uuid("Choose an academic year"),
  name: z
    .string()
    .trim()
    .min(1, "Section name is required")
    .max(10, "Section name is too long")
    .regex(/^[A-Za-z0-9]+$/, "Use letters or numbers only, for example A"),
  capacity: optionalInt(1, 200),
  room: optionalText(40),
});

export type SectionInput = z.infer<typeof sectionSchema>;

export const subjectSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Subject code is required")
    .max(12, "Keep the code short, for example MATH")
    .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers or hyphens"),
  name: z
    .string()
    .trim()
    .min(2, "Subject name is required")
    .max(80, "Subject name is too long"),
  description: optionalText(240),
  is_elective: z.preprocess(
    (value) => value === "on" || value === "true" || value === true,
    z.boolean(),
  ),
});

export type SubjectInput = z.infer<typeof subjectSchema>;
