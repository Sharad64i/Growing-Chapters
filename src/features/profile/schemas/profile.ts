import { z } from "zod";

export const accountProfileSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
  bio: z.string().trim().max(500).optional(),
});

export type AccountProfileInput = z.infer<typeof accountProfileSchema>;
