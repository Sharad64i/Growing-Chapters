"use server";

import { z } from "zod";

import { appUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
});

export type ResetState = { ok: boolean; message: string };

export async function requestPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = schema.safeParse({ email: String(formData.get("email") ?? "") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid email." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, message: "Authentication is not configured." };

  const redirectTo = `${appUrl}/auth/callback?next=/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });
  // Do not reveal whether the email exists.
  if (error) console.error("Password reset request failed", error.message);
  return { ok: true, message: "If an account exists for this email, a password reset link has been sent." };
}
