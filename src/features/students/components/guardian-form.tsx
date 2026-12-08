"use client";

import { useActionState } from "react";

import {
  CheckboxField,
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { addGuardianAction } from "@/features/students/server/actions";
import {
  GUARDIAN_RELATIONSHIP_LABELS,
  GUARDIAN_RELATIONSHIPS,
} from "@/features/students/schemas/student";
import { initialFormState } from "@/lib/form-state";

export function GuardianForm({ studentId }: { studentId: string }) {
  const [state, formAction] = useActionState(
    addGuardianAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="student_id" value={studentId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="first_name"
          label="Guardian first name"
          defaultValue=""
          errors={errors.first_name}
          required
        />
        <TextField
          name="last_name"
          label="Guardian last name"
          defaultValue=""
          errors={errors.last_name}
          required
        />
        <SelectField
          name="relationship"
          label="Relationship"
          placeholder="Select relationship"
          errors={errors.relationship}
          required
          options={GUARDIAN_RELATIONSHIPS.map((relationship) => ({
            value: relationship,
            label: GUARDIAN_RELATIONSHIP_LABELS[relationship],
          }))}
        />
        <TextField
          name="occupation"
          label="Occupation"
          defaultValue=""
          errors={errors.occupation}
        />
        <TextField
          name="email"
          label="Email"
          type="email"
          defaultValue=""
          errors={errors.email}
        />
        <TextField
          name="phone"
          label="Phone"
          type="tel"
          defaultValue=""
          errors={errors.phone}
        />
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <CheckboxField
          name="is_primary"
          label="Primary guardian"
          hint="Replaces any existing primary contact."
        />
        <CheckboxField
          name="is_emergency_contact"
          label="Emergency contact"
        />
      </div>

      <FormMessage state={state} />

      <SubmitButton>Link guardian</SubmitButton>
    </form>
  );
}
