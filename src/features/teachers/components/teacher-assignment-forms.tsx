"use client";

import { useActionState } from "react";

import { CheckboxField, FormMessage, SelectField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  addTeacherClassAssignmentAction,
  addTeacherSubjectAssignmentAction,
} from "@/features/teachers/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { TeacherAssignmentOptions } from "@/features/teachers/server/queries";

export function AddTeacherSubjectForm({
  teacherId,
  options,
}: {
  teacherId: string;
  options: TeacherAssignmentOptions;
}) {
  const [state, formAction] = useActionState(
    addTeacherSubjectAssignmentAction,
    initialFormState,
  );
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="teacher_id" value={teacherId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="subject_id"
          label="Subject"
          placeholder="Select subject"
          errors={errors.subject_id}
          required
          options={options.subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.name} (${subject.code})`,
          }))}
        />
        <SelectField
          name="academic_year_id"
          label="Academic year"
          defaultValue={options.currentYear?.id}
          errors={errors.academic_year_id}
          required
          options={options.years.map((year) => ({
            value: year.id,
            label: year.name + (year.is_current ? " (current)" : ""),
          }))}
        />
      </div>

      <FormMessage state={state} />
      <SubmitButton pendingLabel="Assigning...">Assign subject</SubmitButton>
    </form>
  );
}

export function AddTeacherClassForm({
  teacherId,
  options,
}: {
  teacherId: string;
  options: TeacherAssignmentOptions;
}) {
  const [state, formAction] = useActionState(
    addTeacherClassAssignmentAction,
    initialFormState,
  );
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="teacher_id" value={teacherId} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          name="class_id"
          label="Class"
          placeholder="Select class"
          errors={errors.class_id}
          required
          options={options.classes.map((entry) => ({
            value: entry.id,
            label: entry.name,
          }))}
        />
        <SelectField
          name="section_id"
          label="Section (optional)"
          emptyLabel="All sections"
          errors={errors.section_id}
          options={options.sections.map((section) => ({
            value: section.id,
            label: `${options.classes.find((entry) => entry.id === section.class_id)?.name ?? "Class"} - ${section.name}`,
          }))}
        />
        <SelectField
          name="subject_id"
          label="Subject (for subject teaching)"
          emptyLabel="No subject"
          errors={errors.subject_id}
          options={options.subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.name} (${subject.code})`,
          }))}
        />
        <SelectField
          name="academic_year_id"
          label="Academic year"
          defaultValue={options.currentYear?.id}
          errors={errors.academic_year_id}
          required
          options={options.years.map((year) => ({
            value: year.id,
            label: year.name + (year.is_current ? " (current)" : ""),
          }))}
        />
      </div>

      <CheckboxField
        name="is_class_teacher"
        label="Class teacher (homeroom) for this class/section"
        defaultChecked={false}
      />

      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving assignment...">Save assignment</SubmitButton>
    </form>
  );
}
