"use client";

import { useActionState } from "react";
import { FormMessage, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { inviteSchoolAdminAction } from "@/features/accounts/server/actions";
import { initialFormState } from "@/lib/form-state";

export function InviteSchoolAdminForm() {
  const [state, formAction] = useActionState(inviteSchoolAdminAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="first_name" label="First name" defaultValue="" errors={errors.first_name} required />
        <TextField name="last_name" label="Last name" defaultValue="" errors={errors.last_name} required />
        <TextField name="email" label="Email" type="email" defaultValue="" errors={errors.email} required className="sm:col-span-2" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending invite…">Invite school administrator</SubmitButton>
    </form>
  );
}
