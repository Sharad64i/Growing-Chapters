import { z } from "zod";

/**
 * Public environment values. Only `NEXT_PUBLIC_*` variables are safe here.
 * Supabase values are optional so the UI can run in preview mode without a
 * database. Server code must fail closed when a real integration is required.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z
    .string()
    .trim()
    .url("NEXT_PUBLIC_APP_URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .trim()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().trim().optional().or(z.literal("")),
  NEXT_PUBLIC_DEMO_MODE: z.enum(["true", "false"]).default("true"),
});

const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
});

if (!parsed.success) {
  throw new Error(
    `Invalid public environment configuration: ${parsed.error.issues
      .map((issue) => issue.message)
      .join(", ")}`,
  );
}

export const publicEnv = parsed.data;

/**
 * Preview mode is enabled by default so the design can be reviewed before a
 * Supabase project is connected. It must be disabled for real deployments.
 */
export const isDemoMode = publicEnv.NEXT_PUBLIC_DEMO_MODE !== "false";

/**
 * Canonical application URL used for metadata. Set NEXT_PUBLIC_APP_URL in
 * deployed environments; local development falls back to localhost.
 */
export const appUrl = publicEnv.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}
