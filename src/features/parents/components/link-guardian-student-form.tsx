"use client";

import { useActionState } from "react";
import { CheckboxField, FormMessage, SelectField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { linkGuardianStudentAction } from "@/features/parents/server/actions";
import { initialFormState } from "@/lib/form-state";
import { GUARDIAN_RELATIONSHIP_LABELS, GUARDIAN_RELATIONSHIPS } from "@/features/students/schemas/student";

export function LinkGuardianStudentForm({ guardianId, students }: { guardianId: string; students: { id: string; first_name: string; last_name: string; admission_number: string }[] }) {
  const [state, formAction] = useActionState(linkGuardianStudentAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="guardian_id" value={guardianId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="student_id" label="Student" placeholder="Select student" required errors={errors.student_id} options={students.map((s) => ({ value: s.id, label: `${s.first_name} ${s.last_name} (${s.admission_number})` }))} />
        <SelectField name="relationship" label="Relationship" placeholder="Select relationship" required errors={errors.relationship} options={GUARDIAN_RELATIONSHIPS.map((r) => ({ value: r, label: GUARDIAN_RELATIONSHIP_LABELS[r] }))} />
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <CheckboxField name="is_primary" label="Primary guardian" />
        <CheckboxField name="is_emergency_contact" label="Emergency contact" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Linking…">Link student</SubmitButton>
    </form>
  );
}
