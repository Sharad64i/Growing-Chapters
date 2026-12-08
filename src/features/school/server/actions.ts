"use server";

import { revalidatePath } from "next/cache";

import { schoolProfileSchema } from "@/features/school/schemas/school";
import { rolesCan } from "@/lib/auth/permissions";
import {
  errorState,
  formValues,
  nullify,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";

export async function updateSchoolProfileAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { context, supabase, schoolId } = await getSchoolClient();

  if (!rolesCan(context.dashboardRoles, "school.manage")) {
    return errorState("You do not have permission to edit school settings.");
  }

  const parsed = schoolProfileSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { error } = await supabase
    .from("schools")
    .update(nullify(parsed.data))
    .eq("id", schoolId);

  if (error) {
    console.error("[school] Update profile failed", error.code);

    return {
      status: "error",
      message:
        error.code === "23505"
          ? "Another school already uses that slug or name."
          : "Could not save the school profile.",
    };
  }

  revalidatePath("/dashboard/administrator/school");
  revalidatePath("/dashboard/administrator");

  return successState("School profile saved.");
}
