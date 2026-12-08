import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(max).optional(),
  );

const optionalEmail = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().email("Enter a valid email address").max(160).optional(),
);

const optionalPhone = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .regex(/^[+0-9()\-\s]+$/, "Use digits, spaces, brackets or a leading +")
    .optional(),
);

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format");

export const TEACHER_STATUSES = ["active", "on_leave", "inactive"] as const;

export const TEACHER_STATUS_LABELS: Record<
  (typeof TEACHER_STATUSES)[number],
  string
> = {
  active: "Active",
  on_leave: "On leave",
  inactive: "Inactive",
};

export const teacherSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(80, "First name is too long"),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(80, "Last name is too long"),
  employee_number: z
    .string()
    .trim()
    .min(1, "Employee number is required")
    .max(40, "Employee number is too long")
    .regex(/^[A-Za-z0-9/-]+$/, "Use letters, numbers, hyphens or slashes"),
  joined_on: isoDate,
  email: optionalEmail,
  phone: optionalPhone,
  qualification: optionalText(160),
  specialization: optionalText(160),
  status: z.enum(TEACHER_STATUSES),
});

export type TeacherInput = z.infer<typeof teacherSchema>;

export const teacherInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .max(160),
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(80, "First name is too long"),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(80, "Last name is too long"),
});

export type TeacherInviteInput = z.infer<typeof teacherInviteSchema>;

export const teacherSubjectAssignmentSchema = z.object({
  subject_id: z.string().uuid("Choose a subject"),
  academic_year_id: z.string().uuid("Choose an academic year"),
});

export type TeacherSubjectAssignmentInput = z.infer<
  typeof teacherSubjectAssignmentSchema
>;

export const teacherClassAssignmentSchema = z
  .object({
    class_id: z.string().uuid("Choose a class"),
    section_id: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.string().uuid("Choose a section").optional(),
    ),
    subject_id: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.string().uuid("Choose a subject").optional(),
    ),
    academic_year_id: z.string().uuid("Choose an academic year"),
    is_class_teacher: z.preprocess(
      (value) => value === "on" || value === "true" || value === true,
      z.boolean().default(false),
    ),
  })
  .superRefine((values, context) => {
    if (!values.class_id && values.section_id) {
      context.addIssue({
        code: "custom",
        path: ["class_id"],
        message: "Choose a class before choosing a section",
      });
    }
    if (!values.is_class_teacher && !values.subject_id) {
      context.addIssue({
        code: "custom",
        path: ["subject_id"],
        message: "Select a subject, or mark this as a class teacher assignment.",
      });
    }
  });

export type TeacherClassAssignmentInput = z.infer<
  typeof teacherClassAssignmentSchema
>;
