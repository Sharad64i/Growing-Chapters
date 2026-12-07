"use server";

import { createClient } from "@/lib/supabase/server";
import {
  signInSchema,
  type SignInInput,
} from "@/features/authentication/schemas/auth";

export type SignInResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Server action for email/password sign-in. Validates again on the server and
 * returns a deliberately generic message so account existence is not leaked.
 */
export async function signIn(input: SignInInput): Promise<SignInResult> {
  const parsed = signInSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your details and try again.",
    };
  }

  const supabase = await createClient();

  if (!supabase) {
    return {
      ok: false,
      error:
        "Supabase is not connected yet. Add your project URL and anon key to .env.local, or continue in preview mode.",
    };
  }

  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    console.error("[auth] Sign-in failed", error.code ?? error.message);

    return {
      ok: false,
      error: "We could not sign you in. Check your email and password.",
    };
  }

  return { ok: true };
}
