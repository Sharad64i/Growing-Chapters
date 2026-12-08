"use client";

import { useActionState } from "react";

import {
  CheckboxField,
  FormMessage,
  TextField,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createSubjectAction,
  updateSubjectAction,
} from "@/features/academics/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { SubjectRow } from "@/types/database";

export function SubjectForm({
  mode,
  subject,
}: {
  mode: "create" | "edit";
  subject?: SubjectRow;
}) {
  const [state, formAction] = useActionState(
    mode === "create" ? createSubjectAction : updateSubjectAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {subject ? <input type="hidden" name="id" value={subject.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
        <TextField
          name="code"
          label="Code"
          placeholder="MATH"
          maxLength={12}
          defaultValue={subject?.code}
          errors={errors.code}
          required
        />
        <TextField
          name="name"
          label="Subject name"
          placeholder="Mathematics"
          defaultValue={subject?.name}
          errors={errors.name}
          required
        />
      </div>

      <TextareaField
        name="description"
        label="Description"
        defaultValue={subject?.description}
        errors={errors.description}
        placeholder="Optional note shown to staff."
      />

      <CheckboxField
        name="is_elective"
        label="Elective subject"
        hint="Students choose this subject instead of it being compulsory."
        defaultChecked={subject?.is_elective ?? false}
      />

      <FormMessage state={state} />

      <SubmitButton>
        {mode === "create" ? "Create subject" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
