import "server-only";

import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSchoolMembership, type SchoolContext } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type SchoolClient = {
  context: SchoolContext;
  supabase: SupabaseClient<Database>;
  schoolId: string;
};

/**
 * Resolves the tenant scope for reads and mutations. Returning a single object
 * makes it hard to accidentally use a different school id than the one the
 * caller is a member of.
 */
export async function getSchoolClient(): Promise<SchoolClient> {
  const context = await requireSchoolMembership();
  const supabase = await createClient();

  if (!supabase) {
    redirect("/sign-in");
  }

  return { context, supabase, schoolId: context.school.id };
}
