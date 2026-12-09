import { z } from "zod";

const uuidField = z.string().uuid("Choose a valid reference");

const timeField = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
    "Use a time in HH:MM or HH:MM:SS format",
  );

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

export const timetableEntrySchema = z
  .object({
    academic_year_id: uuidField,
    class_id: uuidField,
    section_id: uuidField,
    subject_id: uuidField,
    teacher_id: uuidField,
    day_of_week: z
      .number()
      .int("Day of week must be a whole number")
      .min(1, "Day of week must be between 1 and 7")
      .max(7, "Day of week must be between 1 and 7"),
    period_number: z
      .number()
      .int("Period number must be a whole number")
      .min(1, "Period number must be at least 1"),
    start_time: timeField,
    end_time: timeField,
    room: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.string().trim().max(20, "Room is too long").optional(),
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
  });

export type TimetableEntryInput = z.infer<typeof timetableEntrySchema>;

export const timetableFiltersSchema = z.object({
  academic_year_id: uuidField.optional(),
  class_id: uuidField.optional(),
  section_id: uuidField.optional(),
  teacher_id: uuidField.optional(),
  day_of_week: z.number().int().min(1).max(7).optional(),
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
