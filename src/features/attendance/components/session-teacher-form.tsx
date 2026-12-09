"use client";

import { useActionState } from "react";

import { FormMessage, SelectField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { authorizeSessionTeacherAction } from "@/features/attendance/server/actions";
import { initialFormState } from "@/lib/form-state";

export function SessionTeacherForm({
  sessionId,
  teachers,
}: {
  sessionId: string;
  teachers: readonly { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(
    authorizeSessionTeacherAction,
    initialFormState,
  );

  if (teachers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Every active teacher already has access to this session.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="session_id" value={sessionId} />
      <SelectField
        name="teacher_id"
        label="Subject teacher"
        placeholder="Choose a teacher"
        options={teachers.map((teacher) => ({
          value: teacher.id,
          label: teacher.name,
        }))}
        required
      />
      <FormMessage state={state} />
      <SubmitButton size="sm">Authorise teacher</SubmitButton>
    </form>
  );
}
