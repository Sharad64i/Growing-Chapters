import "server-only";

import { getAuthContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow } from "@/types/database";

export type MyAccountProfile = {
  email: string;
  schoolName: string | null;
  profile: UserProfileRow | null;
};

export async function getMyAccountProfile(): Promise<MyAccountProfile | null> {
  const context = await getAuthContext();
  if (!context) return null;

  const supabase = await createClient();
  if (!supabase) {
    return {
      email: context.user.email,
      schoolName: context.school?.name ?? null,
      profile: null,
    };
  }

  const { data } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", context.user.id)
    .maybeSingle();

  return {
    email: context.user.email,
    schoolName: context.school?.name ?? null,
    profile: data ?? null,
  };
}
