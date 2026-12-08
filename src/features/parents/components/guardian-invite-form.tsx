"use client";

import { useActionState } from "react";
import { FormMessage, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { inviteGuardianAction } from "@/features/parents/server/actions";
import { initialFormState } from "@/lib/form-state";

export function GuardianInviteForm({ guardianId, defaultFirstName, defaultLastName, defaultEmail }: { guardianId: string; defaultFirstName: string; defaultLastName: string; defaultEmail?: string | null; }) {
  const [state, formAction] = useActionState(inviteGuardianAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="guardian_id" value={guardianId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="first_name" label="First name" defaultValue={defaultFirstName} errors={errors.first_name} required />
        <TextField name="last_name" label="Last name" defaultValue={defaultLastName} errors={errors.last_name} required />
        <TextField name="email" label="Account email" type="email" defaultValue={defaultEmail ?? ""} errors={errors.email} required className="sm:col-span-2" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending invite…">Send invitation</SubmitButton>
    </form>
  );
}
