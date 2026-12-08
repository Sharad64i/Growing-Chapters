"use client";

import { useActionState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createSectionAction,
  updateSectionAction,
} from "@/features/academics/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { AcademicYearRow, ClassRow, SectionRow } from "@/types/database";

export function SectionForm({
  mode,
  section,
  classes,
  years,
}: {
  mode: "create" | "edit";
  section?: SectionRow;
  classes: readonly ClassRow[];
  years: readonly AcademicYearRow[];
}) {
  const [state, formAction] = useActionState(
    mode === "create" ? createSectionAction : updateSectionAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};
  const currentYear = years.find((year) => year.is_current) ?? years[0];

  return (
    <form action={formAction} className="space-y-4">
      {section ? <input type="hidden" name="id" value={section.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="class_id"
          label="Class"
          placeholder="Choose a class"
          defaultValue={section?.class_id ?? ""}
          errors={errors.class_id}
          options={classes.map((entry) => ({
            value: entry.id,
            label: entry.name,
          }))}
          required
        />
        <SelectField
          name="academic_year_id"
          label="Academic year"
          placeholder="Choose a year"
          defaultValue={section?.academic_year_id ?? currentYear?.id ?? ""}
          errors={errors.academic_year_id}
          options={years.map((year) => ({
            value: year.id,
            label: year.is_current ? `${year.name} (current)` : year.name,
          }))}
          required
        />
        <TextField
          name="name"
          label="Section"
          placeholder="A"
          maxLength={10}
          defaultValue={section?.name}
          errors={errors.name}
          hint="Usually A, B, C…"
          required
        />
        <TextField
          name="capacity"
          label="Capacity"
          type="number"
          min={1}
          max={200}
          defaultValue={section?.capacity ?? undefined}
          errors={errors.capacity}
          hint="Optional. Used for enrolment planning."
        />
        <TextField
          name="room"
          label="Room"
          placeholder="Room 12"
          defaultValue={section?.room}
          errors={errors.room}
          className="sm:col-span-2"
        />
      </div>

      <FormMessage state={state} />

      <SubmitButton>
        {mode === "create" ? "Create section" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
