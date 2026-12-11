"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  CheckboxField,
  FormMessage,
  SelectField,
  TextField,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  evaluationCategories,
  evaluationCategoryLabels,
} from "@/features/evaluations/schemas/evaluation";
import { saveEvaluationAction } from "@/features/evaluations/server/actions";
import type {
  EvaluationRecord,
  EvaluationStudentOption,
} from "@/features/evaluations/server/queries";
import { initialFormState } from "@/lib/form-state";

type EvaluationFormProps = {
  mode: "create" | "edit";
  evaluation?: EvaluationRecord | null;
  students: EvaluationStudentOption[];
  cancelHref: string;
};

function studentLabel(student: EvaluationStudentOption): string {
  const parts = [student.name];

  if (student.className) {
    parts.push(
      student.sectionName
        ? `${student.className} · ${student.sectionName}`
        : student.className,
    );
  }

  return parts.join(" — ");
}

export function EvaluationForm({
  mode,
  evaluation,
  students,
  cancelHref,
}: EvaluationFormProps) {
  const [state, formAction] = useActionState(
    saveEvaluationAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {evaluation ? <input type="hidden" name="id" value={evaluation.id} /> : null}

      {evaluation ? (
        <>
          <input type="hidden" name="student_id" value={evaluation.student_id} />
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
            <span className="font-medium">{evaluation.studentName}</span>
            {evaluation.className ? (
              <span className="text-muted-foreground">
                {" "}
                · {evaluation.className}
                {evaluation.sectionName ? ` · ${evaluation.sectionName}` : ""}
              </span>
            ) : null}
          </div>
        </>
      ) : (
        <SelectField
          name="student_id"
          label="Student"
          required
          emptyLabel={
            students.length === 0 ? "No students available" : "Select a student"
          }
          disabled={students.length === 0}
          hint="Only students you teach are listed."
          options={students.map((student) => ({
            value: student.id,
            label: studentLabel(student),
          }))}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="category"
          label="Category"
          required
          defaultValue={evaluation?.category ?? "academic"}
          options={evaluationCategories.map((category) => ({
            value: category,
            label: evaluationCategoryLabels[category],
          }))}
        />
        <TextField
          name="title"
          label="Title"
          required
          maxLength={140}
          defaultValue={evaluation?.title ?? ""}
          placeholder="For example: Strong progress in fractions"
        />
      </div>

      <TextareaField
        name="body"
        label="Feedback"
        required
        defaultValue={evaluation?.body ?? ""}
        placeholder="What is going well, and what should the student focus on next?"
        rows={5}
        hint="Keep it specific, constructive and suitable for the student and guardian to read."
      />

      <CheckboxField
        name="visible_to_parent"
        label="Share with the student and guardian"
        hint="Unshared notes are only visible to staff and are not shown in the portals."
        defaultChecked={
          evaluation ? evaluation.visible_to_parent : true
        }
      />

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>
          {mode === "create" ? "Save evaluation" : "Save changes"}
        </SubmitButton>
        <Link
          href={cancelHref}
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
