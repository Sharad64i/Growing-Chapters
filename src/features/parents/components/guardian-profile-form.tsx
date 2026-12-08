"use client";

import { useActionState } from "react";
import { FormMessage, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { createGuardianAction, updateGuardianAction } from "@/features/parents/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { GuardianRow } from "@/types/database";

export function GuardianProfileForm({ guardian }: { guardian?: GuardianRow }) {
  const action = guardian ? updateGuardianAction : createGuardianAction;
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {guardian ? <input type="hidden" name="id" value={guardian.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="first_name" label="First name" defaultValue={guardian?.first_name ?? ""} errors={errors.first_name} required />
        <TextField name="last_name" label="Last name" defaultValue={guardian?.last_name ?? ""} errors={errors.last_name} required />
        <TextField name="email" label="Email" type="email" defaultValue={guardian?.email ?? ""} errors={errors.email} />
        <TextField name="phone" label="Phone" type="tel" defaultValue={guardian?.phone ?? ""} errors={errors.phone} />
        <TextField name="occupation" label="Occupation" defaultValue={guardian?.occupation ?? ""} errors={errors.occupation} />
        <TextField name="address" label="Address" defaultValue={guardian?.address ?? ""} errors={errors.address} className="sm:col-span-2" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">{guardian ? "Save changes" : "Create guardian"}</SubmitButton>
    </form>
  );
}
