"use client";

import { useActionState } from "react";
import { FormMessage, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { inviteStudentAccountAction } from "@/features/accounts/server/actions";
import { initialFormState } from "@/lib/form-state";

export function InviteStudentForm({ studentId, defaultFirstName, defaultLastName }: { studentId: string; defaultFirstName: string; defaultLastName: string }) {
  const [state, formAction] = useActionState(inviteStudentAccountAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="student_id" value={studentId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="first_name" label="First name" defaultValue={defaultFirstName} errors={errors.first_name} required />
        <TextField name="last_name" label="Last name" defaultValue={defaultLastName} errors={errors.last_name} required />
        <TextField name="email" label="Student email" type="email" defaultValue="" errors={errors.email} required className="sm:col-span-2" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending invite…">Send student invitation</SubmitButton>
    </form>
  );
}
