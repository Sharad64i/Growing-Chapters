"use client";

import { useActionState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createClassAction,
  updateClassAction,
} from "@/features/academics/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { CampusRow, ClassRow } from "@/types/database";

export function ClassForm({
  mode,
  classRow,
  campuses,
}: {
  mode: "create" | "edit";
  classRow?: ClassRow;
  campuses: readonly CampusRow[];
}) {
  const [state, formAction] = useActionState(
    mode === "create" ? createClassAction : updateClassAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {classRow ? <input type="hidden" name="id" value={classRow.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Class name"
          placeholder="Class 6"
          defaultValue={classRow?.name}
          errors={errors.name}
          required
        />
        <TextField
          name="level"
          label="Level (1–12)"
          type="number"
          min={1}
          max={12}
          defaultValue={classRow?.level}
          errors={errors.level}
          required
        />
        <TextField
          name="code"
          label="Code"
          placeholder="C6"
          defaultValue={classRow?.code}
          errors={errors.code}
          hint="Optional short code used in reports."
        />
        <SelectField
          name="campus_id"
          label="Campus"
          emptyLabel="No campus"
          defaultValue={classRow?.campus_id ?? ""}
          errors={errors.campus_id}
          options={campuses.map((campus) => ({
            value: campus.id,
            label: campus.name,
          }))}
        />
      </div>

      <TextareaField
        name="description"
        label="Description"
        defaultValue={classRow?.description}
        errors={errors.description}
        placeholder="Optional note about this class."
      />

      <FormMessage state={state} />

      <SubmitButton>
        {mode === "create" ? "Create class" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
