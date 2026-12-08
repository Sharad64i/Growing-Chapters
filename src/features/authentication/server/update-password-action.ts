"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  confirmPassword: z.string().min(1, "Confirm your password."),
}).refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match.", path: ["confirmPassword"] });

export type UpdatePasswordState = { ok: boolean; message: string };

export async function updatePassword(_prev: UpdatePasswordState, formData: FormData): Promise<UpdatePasswordState> {
  const parsed = schema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid password." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, message: "Authentication is not configured." };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Your reset link is invalid or expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: "Could not update password. Please request a new reset link." };
  return { ok: true, message: "Password updated. You can now sign in." };
}
