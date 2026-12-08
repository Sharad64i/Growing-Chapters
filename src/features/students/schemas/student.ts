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

const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

export const GENDERS = [
  "male",
  "female",
  "non_binary",
  "other",
  "prefer_not_to_say",
] as const;

export const STUDENT_STATUSES = [
  "active",
  "graduated",
  "transferred",
  "withdrawn",
  "suspended",
] as const;

export const ENROLLMENT_STATUSES = [
  "enrolled",
  "promoted",
  "repeated",
  "completed",
  "transferred",
  "withdrawn",
] as const;

export const GUARDIAN_RELATIONSHIPS = [
  "mother",
  "father",
  "guardian",
  "grandparent",
  "sibling",
  "other",
] as const;

export const STUDENT_DOCUMENT_TYPES = [
  "birth_certificate",
  "transfer_certificate",
  "identity",
  "medical",
  "report_card",
  "other",
] as const;

export const STUDENT_STATUS_LABELS: Record<
  (typeof STUDENT_STATUSES)[number],
  string
> = {
  active: "Active",
  graduated: "Graduated",
  transferred: "Transferred",
  withdrawn: "Withdrawn",
  suspended: "Suspended",
};

export const GENDER_LABELS: Record<(typeof GENDERS)[number], string> = {
  male: "Male",
  female: "Female",
  non_binary: "Non-binary",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

export const GUARDIAN_RELATIONSHIP_LABELS: Record<
  (typeof GUARDIAN_RELATIONSHIPS)[number],
  string
> = {
  mother: "Mother",
  father: "Father",
  guardian: "Guardian",
  grandparent: "Grandparent",
  sibling: "Sibling",
  other: "Other",
};

export const ENROLLMENT_STATUS_LABELS: Record<
  (typeof ENROLLMENT_STATUSES)[number],
  string
> = {
  enrolled: "Enrolled",
  promoted: "Promoted",
  repeated: "Repeated",
  completed: "Completed",
  transferred: "Transferred",
  withdrawn: "Withdrawn",
};

export const STUDENT_DOCUMENT_TYPE_LABELS: Record<
  (typeof STUDENT_DOCUMENT_TYPES)[number],
  string
> = {
  birth_certificate: "Birth certificate",
  transfer_certificate: "Transfer certificate",
  identity: "Identity document",
  medical: "Medical record",
  report_card: "Report card",
  other: "Other",
};

export const studentSchema = z
  .object({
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
    admission_number: z
      .string()
      .trim()
      .min(1, "Admission number is required")
      .max(40, "Admission number is too long")
      .regex(/^[A-Za-z0-9/-]+$/, "Use letters, numbers, hyphens or slashes"),
    admission_date: isoDate,
    date_of_birth: isoDate,
    gender: z.enum(GENDERS),
    email: optionalEmail,
    phone: optionalPhone,
    class_id: optionalUuid("Choose a class"),
    section_id: optionalUuid("Choose a section"),
    status: z.enum(STUDENT_STATUSES),
    blood_group: optionalText(12),
    address: optionalText(400),
    emergency_contact_name: optionalText(120),
    emergency_contact_phone: optionalPhone,
  })
  .superRefine((values, context) => {
    if (values.section_id && !values.class_id) {
      context.addIssue({
        code: "custom",
        path: ["class_id"],
        message: "Choose a class before choosing a section",
      });
    }

    const today = new Date().toISOString().slice(0, 10);

    if (values.date_of_birth >= today) {
      context.addIssue({
        code: "custom",
        path: ["date_of_birth"],
        message: "Date of birth must be in the past",
      });
    }

    if (values.admission_date < values.date_of_birth) {
      context.addIssue({
        code: "custom",
        path: ["admission_date"],
        message: "Admission cannot predate the date of birth",
      });
    }
  });

export type StudentInput = z.infer<typeof studentSchema>;

export const guardianSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "Guardian first name is required")
    .max(80, "First name is too long"),
  last_name: z
    .string()
    .trim()
    .min(1, "Guardian last name is required")
    .max(80, "Last name is too long"),
  relationship: z.enum(GUARDIAN_RELATIONSHIPS),
  email: optionalEmail,
  phone: optionalPhone,
  occupation: optionalText(120),
  is_primary: checkbox,
  is_emergency_contact: checkbox,
});

export type GuardianInput = z.infer<typeof guardianSchema>;

export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const documentMetadataSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the document a title")
    .max(120, "Title is too long"),
  document_type: z.enum(STUDENT_DOCUMENT_TYPES),
});

export type DocumentMetadataInput = z.infer<typeof documentMetadataSchema>;
