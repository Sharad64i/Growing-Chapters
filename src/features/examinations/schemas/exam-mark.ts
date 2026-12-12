import { z } from "zod";

const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z.string().trim().max(max).nullable(),
  );

const nullableMark = z.preprocess(
  (value) =>
    value == null || (typeof value === "string" && value.trim() === "")
      ? null
      : value,
  z.coerce
    .number({ error: "Enter valid marks" })
    .min(0, "Marks cannot be negative")
    .max(1000, "Marks cannot exceed 1000")
    .nullable(),
);

export const examMarkEntrySchema = z
  .object({
    student_id: z.string().uuid("Choose a valid student"),
    marks_obtained: nullableMark,
    is_absent: checkbox,
    remarks: optionalText(500),
  })
  .superRefine((values, context) => {
    if (values.is_absent && values.marks_obtained !== null) {
      context.addIssue({
        code: "custom",
        path: ["marks_obtained"],
        message: "Clear the marks for an absent student.",
      });
    }

    if (!values.is_absent && values.marks_obtained === null) {
      context.addIssue({
        code: "custom",
        path: ["marks_obtained"],
        message: "Enter marks or mark the student absent.",
      });
    }
  });

export type ExamMarkEntryInput = z.infer<typeof examMarkEntrySchema>;
