import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabasePublicConfig } from "@/lib/env";
import { requireSupabaseServiceRoleKey } from "@/lib/env.server";
import type { Database } from "@/types/database";

/**
 * Privileged client that bypasses RLS. Only use it in trusted server jobs.
 * Prefer the request-scoped client in `server.ts` for anything a user triggers.
 */
export function createAdminClient(): SupabaseClient<Database> {
  const config = getSupabasePublicConfig();

  if (!config) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return createSupabaseClient<Database>(
    config.url,
    requireSupabaseServiceRoleKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
