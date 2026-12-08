"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { sendParentMessageAction } from "@/features/parents/server/actions";
import { initialFormState } from "@/lib/form-state";
import { Label } from "@/components/ui/label";

export function ParentMessageForm({ students }: { students: { id: string; first_name: string; last_name: string }[] }) {
  const [state, formAction] = useActionState(sendParentMessageAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="subject" label="Subject" defaultValue="" errors={errors.subject} required />
        <SelectField name="student_id" label="About student (optional)" emptyLabel="General" options={students.map((s) => ({ value: s.id, label: `${s.first_name} ${s.last_name}` }))} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="field-body">Message <span className="text-destructive" aria-hidden>*</span></Label>
        <textarea id="field-body" name="body" required className="min-h-28 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm" placeholder="Write your message to the school..." />
        {errors.body?.[0] ? <p className="text-xs text-destructive">{errors.body[0]}</p> : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Send message</SubmitButton>
    </form>
  );
}
