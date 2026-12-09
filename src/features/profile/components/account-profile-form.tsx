"use client";

import { useActionState } from "react";

import { FormMessage, TextField, TextareaField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { updateMyAccountProfileAction } from "@/features/profile/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { UserProfileRow } from "@/types/database";

type AccountProfileFormProps = {
  profile: UserProfileRow | null;
  email: string;
};

export function AccountProfileForm({ profile, email }: AccountProfileFormProps) {
  const [state, formAction] = useActionState(updateMyAccountProfileAction, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="first_name" label="First name" defaultValue={profile?.first_name ?? ""} errors={errors.first_name} required />
        <TextField name="last_name" label="Last name" defaultValue={profile?.last_name ?? ""} errors={errors.last_name} required />
        <TextField name="email" label="Email" type="email" defaultValue={email} disabled className="sm:col-span-2" hint="Contact a school administrator to change your sign-in email." />
        <TextareaField name="bio" label="About you" defaultValue={profile?.bio ?? ""} errors={errors.bio} className="sm:col-span-2" rows={3} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving...">Save profile</SubmitButton>
    </form>
  );
}
