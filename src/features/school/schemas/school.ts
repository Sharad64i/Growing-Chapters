import { z } from "zod";

/**
 * Empty form fields arrive as "". They are normalised to `undefined` so a
 * single schema can handle both "not provided" and "clear this value".
 */
const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(max).optional(),
  );

const optionalEmail = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().email("Enter a valid email address").optional(),
);

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().url("Enter a valid URL, including https://").optional(),
);

export const schoolProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "School name must be at least 2 characters")
    .max(120, "School name is too long"),
  short_name: optionalText(40),
  email: optionalEmail,
  phone: optionalText(40),
  website: optionalUrl,
  address_line1: optionalText(160),
  address_line2: optionalText(160),
  city: optionalText(80),
  state: optionalText(80),
  postal_code: optionalText(20),
  country: z
    .string()
    .trim()
    .min(2, "Country is required")
    .max(60, "Country is too long"),
  timezone: z.string().trim().min(1, "Timezone is required"),
  locale: z.string().trim().min(2, "Locale is required"),
});

export type SchoolProfileInput = z.infer<typeof schoolProfileSchema>;
