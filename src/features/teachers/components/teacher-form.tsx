"use client";

import { useActionState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  TEACHER_STATUSES,
  TEACHER_STATUS_LABELS,
} from "@/features/teachers/schemas/teacher";
import {
  createTeacherAction,
  updateTeacherAction,
} from "@/features/teachers/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { TeacherRow } from "@/types/database";

export function TeacherForm({
  mode,
  teacher,
}: {
  mode: "create" | "edit";
  teacher?: TeacherRow;
}) {
  const action = mode === "create" ? createTeacherAction : updateTeacherAction;
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5">
      {teacher ? <input type="hidden" name="id" value={teacher.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="first_name"
          label="First name"
          defaultValue={teacher?.first_name ?? ""}
          errors={errors.first_name}
          required
        />
        <TextField
          name="last_name"
          label="Last name"
          defaultValue={teacher?.last_name ?? ""}
          errors={errors.last_name}
          required
        />
        <TextField
          name="employee_number"
          label="Employee number"
          defaultValue={teacher?.employee_number ?? ""}
          errors={errors.employee_number}
          required
        />
        <TextField
          name="joined_on"
          label="Joined on"
          type="date"
          defaultValue={teacher?.joined_on ?? ""}
          errors={errors.joined_on}
          required
        />
        <TextField
          name="email"
          label="Email"
          type="email"
          defaultValue={teacher?.email ?? ""}
          errors={errors.email}
        />
        <TextField
          name="phone"
          label="Phone"
          type="tel"
          defaultValue={teacher?.phone ?? ""}
          errors={errors.phone}
        />
        <TextField
          name="qualification"
          label="Qualification"
          defaultValue={teacher?.qualification ?? ""}
          errors={errors.qualification}
        />
        <TextField
          name="specialization"
          label="Specialization"
          defaultValue={teacher?.specialization ?? ""}
          errors={errors.specialization}
        />
        <SelectField
          name="status"
          label="Status"
          defaultValue={teacher?.status ?? "active"}
          errors={errors.status}
          options={TEACHER_STATUSES.map((status) => ({
            value: status,
            label: TEACHER_STATUS_LABELS[status],
          }))}
        />
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingLabel={mode === "create" ? "Creating…" : "Saving…"}>
        {mode === "create" ? "Create teacher" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
