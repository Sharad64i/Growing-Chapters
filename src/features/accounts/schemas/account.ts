import { z } from "zod";

export const inviteAccountSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address").max(160),
  first_name: z.string().trim().min(1, "First name is required").max(80),
  last_name: z.string().trim().min(1, "Last name is required").max(80),
});

export type InviteAccountInput = z.infer<typeof inviteAccountSchema>;
