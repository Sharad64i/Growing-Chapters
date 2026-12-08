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

export const guardianSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
  email: optionalEmail,
  phone: optionalPhone,
  occupation: optionalText(120),
  address: optionalText(400),
});

export type GuardianInput = z.infer<typeof guardianSchema>;

export const guardianInviteSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address").max(160),
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
});

export type GuardianInviteInput = z.infer<typeof guardianInviteSchema>;

export const guardianLinkSchema = z.object({
  student_id: z.string().uuid("Choose a student"),
  relationship: z.enum(["mother", "father", "guardian", "grandparent", "sibling", "other"]),
  is_primary: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  is_emergency_contact: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});

export type GuardianLinkInput = z.infer<typeof guardianLinkSchema>;

export const parentMessageSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required").max(160),
  body: z.string().trim().min(1, "Message is required").max(4000),
  student_id: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().uuid().optional(),
  ),
});

export type ParentMessageInput = z.infer<typeof parentMessageSchema>;
