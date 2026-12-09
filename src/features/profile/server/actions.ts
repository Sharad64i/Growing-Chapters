"use server";

import { revalidatePath } from "next/cache";

import { accountProfileSchema } from "@/features/profile/schemas/profile";
import { getAuthContext } from "@/lib/auth/session";
import { errorState, formValues, successState, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

export async function updateMyAccountProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const context = await getAuthContext();
  if (!context) return errorState("You must be signed in to update your profile.");

  const parsed = accountProfileSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const supabase = await createClient();
  if (!supabase) return errorState("Authentication is not configured.");

  // Some accounts are created without a user_profiles row, so insert-or-update
  // keeps the page usable for every role instead of silently doing nothing.
  const { error } = await supabase
    .from("user_profiles")
    .upsert(
      {
        user_id: context.user.id,
        first_name: parsed.data.first_name,
        last_name: parsed.data.last_name,
        bio: parsed.data.bio || null,
      },
      { onConflict: "user_id" },
    );

  if (error) return errorState("Could not update your profile.");

  const role = context.primaryRole;
  if (role) revalidatePath(`/dashboard/${role}/profile`);
  revalidatePath("/dashboard");
  return successState("Profile updated.");
}
