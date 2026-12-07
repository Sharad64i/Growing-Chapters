import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional().or(z.literal("")),
});

const parsed = serverEnvSchema.safeParse({
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
});

if (!parsed.success) {
  throw new Error(
    `Invalid server environment configuration: ${parsed.error.issues
      .map((issue) => issue.message)
      .join(", ")}`,
  );
}

const serverEnv = parsed.data;

/**
 * The service-role key bypasses Row Level Security. It must only be used by
 * trusted server jobs (for example, invitations or storage maintenance) and
 * never imported into client components.
 */
export function requireSupabaseServiceRoleKey(): string {
  const key = serverEnv.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. Add it to your local .env.local before running privileged server jobs.",
    );
  }

  return key;
}
