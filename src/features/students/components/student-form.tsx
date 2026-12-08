"use client";

import { useActionState, useState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  createStudentAction,
  updateStudentAction,
} from "@/features/students/server/actions";
import {
  GENDER_LABELS,
  GENDERS,
  STUDENT_STATUSES,
  STUDENT_STATUS_LABELS,
} from "@/features/students/schemas/student";
import type { StudentFormOptions } from "@/features/students/server/queries";
import { initialFormState } from "@/lib/form-state";
import type { StudentRow } from "@/types/database";

export function StudentForm({
  mode,
  student,
  options,
}: {
  mode: "create" | "edit";
  student?: StudentRow;
  options: StudentFormOptions;
}) {
  const [state, formAction] = useActionState(
    mode === "create" ? createStudentAction : updateStudentAction,
    initialFormState,
  );

  const [classId, setClassId] = useState(student?.class_id ?? "");
  const [sectionId, setSectionId] = useState(student?.section_id ?? "");

  const errors = state.fieldErrors ?? {};
  const sectionOptions = options.sections
    .filter((section) => section.class_id === classId)
    .map((section) => ({
      value: section.id,
      label: `Section ${section.name}`,
    }));

  return (
    <form action={formAction} className="space-y-6">
      {student ? <input type="hidden" name="id" value={student.id} /> : null}

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Personal details</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="first_name"
            label="First name"
            placeholder="Maya"
            defaultValue={student?.first_name}
            errors={errors.first_name}
            autoComplete="given-name"
            required
          />
          <TextField
            name="last_name"
            label="Last name"
            placeholder="Sharma"
            defaultValue={student?.last_name}
            errors={errors.last_name}
            autoComplete="family-name"
            required
          />
          <TextField
            name="date_of_birth"
            label="Date of birth"
            type="date"
            defaultValue={student?.date_of_birth}
            errors={errors.date_of_birth}
            required
          />
          <SelectField
            name="gender"
            label="Gender"
            placeholder="Select gender"
            defaultValue={student?.gender ?? ""}
            errors={errors.gender}
            required
            options={GENDERS.map((gender) => ({
              value: gender,
              label: GENDER_LABELS[gender],
            }))}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Admission and placement</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="admission_number"
            label="Admission number"
            placeholder="NIS-2026-0101"
            defaultValue={student?.admission_number}
            errors={errors.admission_number}
            hint="Unique within this school."
            required
          />
          <TextField
            name="admission_date"
            label="Admission date"
            type="date"
            defaultValue={student?.admission_date}
            errors={errors.admission_date}
            required
          />
          <SelectField
            name="class_id"
            label="Class"
            emptyLabel="Not enrolled"
            value={classId}
            onChange={(event) => {
              setClassId(event.target.value);
              setSectionId("");
            }}
            errors={errors.class_id}
            options={options.classes.map((entry) => ({
              value: entry.id,
              label: entry.name,
            }))}
          />
          <SelectField
            name="section_id"
            label="Section"
            emptyLabel={classId ? "No section" : "Choose a class first"}
            value={sectionId}
            onChange={(event) => setSectionId(event.target.value)}
            errors={errors.section_id}
            disabled={!classId}
            options={sectionOptions}
          />
          <SelectField
            name="status"
            label="Status"
            defaultValue={student?.status ?? "active"}
            errors={errors.status}
            options={STUDENT_STATUSES.map((status) => ({
              value: status,
              label: STUDENT_STATUS_LABELS[status],
            }))}
          />
          <TextField
            name="blood_group"
            label="Blood group"
            placeholder="O+"
            defaultValue={student?.blood_group}
            errors={errors.blood_group}
          />
        </div>

        {options.currentYear ? (
          <p className="text-xs text-muted-foreground">
            Class and section apply to {options.currentYear.name}. Previous
            placements are kept in the academic history below.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No academic year is current yet. Set one under Academics before
            enrolment is recorded.
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Contact details</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="email"
            label="Student email"
            type="email"
            placeholder="maya@example.com"
            defaultValue={student?.email}
            errors={errors.email}
            autoComplete="email"
          />
          <TextField
            name="phone"
            label="Student phone"
            type="tel"
            placeholder="+91 98450 11001"
            defaultValue={student?.phone}
            errors={errors.phone}
            autoComplete="tel"
          />
          <TextField
            name="emergency_contact_name"
            label="Emergency contact"
            placeholder="Priya Sharma"
            defaultValue={student?.emergency_contact_name}
            errors={errors.emergency_contact_name}
          />
          <TextField
            name="emergency_contact_phone"
            label="Emergency phone"
            type="tel"
            placeholder="+91 98450 11001"
            defaultValue={student?.emergency_contact_phone}
            errors={errors.emergency_contact_phone}
          />
        </div>

        <TextareaField
          name="address"
          label="Address"
          placeholder="House, street, city, state, postal code"
          defaultValue={student?.address}
          errors={errors.address}
        />
      </fieldset>

      <FormMessage state={state} />

      <SubmitButton>
        {mode === "create" ? "Create student" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
