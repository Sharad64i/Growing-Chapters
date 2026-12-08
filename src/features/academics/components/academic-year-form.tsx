"use client";

import { useActionState } from "react";

import {
  CheckboxField,
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createAcademicYearAction,
  updateAcademicYearAction,
} from "@/features/academics/server/actions";
import { ACADEMIC_YEAR_STATUSES } from "@/features/academics/schemas/academics";
import { initialFormState } from "@/lib/form-state";
import type { AcademicYearRow } from "@/types/database";

const statusLabels: Record<string, string> = {
  planned: "Planned",
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};

export function AcademicYearForm({
  mode,
  year,
}: {
  mode: "create" | "edit";
  year?: AcademicYearRow;
}) {
  const [state, formAction] = useActionState(
    mode === "create" ? createAcademicYearAction : updateAcademicYearAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-4">
      {year ? <input type="hidden" name="id" value={year.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Year name"
          placeholder="2026–27"
          defaultValue={year?.name}
          errors={errors.name}
          required
        />
        <SelectField
          name="status"
          label="Status"
          defaultValue={year?.status ?? "planned"}
          errors={errors.status}
          options={ACADEMIC_YEAR_STATUSES.map((value) => ({
            value,
            label: statusLabels[value] ?? value,
          }))}
          required
        />
        <TextField
          name="start_date"
          label="Start date"
          type="date"
          defaultValue={year?.start_date ?? `${new Date().getFullYear()}-04-01`}
          errors={errors.start_date}
          required
        />
        <TextField
          name="end_date"
          label="End date"
          type="date"
          defaultValue={year?.end_date ?? `${new Date().getFullYear() + 1}-03-31`}
          errors={errors.end_date}
          required
        />
      </div>

      <CheckboxField
        name="is_current"
        label="Make this the current academic year"
        hint={`Only one year can be current. Today is ${today}.`}
        defaultChecked={year?.is_current ?? false}
      />

      <FormMessage state={state} />

      <SubmitButton>
        {mode === "create" ? "Create academic year" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
