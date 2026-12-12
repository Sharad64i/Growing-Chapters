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
import { Button } from "@/components/ui/button";
import {
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
} from "@/features/examinations/schemas/examination";
import { saveExamAction } from "@/features/examinations/server/actions";
import type {
  ExamOptionSet,
  ExamWithRelations,
} from "@/features/examinations/server/queries";
import { initialFormState } from "@/lib/form-state";

type ExamFormProps = {
  mode: "create" | "edit";
  exam?: ExamWithRelations | null;
  options: ExamOptionSet;
  cancelHref?: string;
};

export function ExamForm({ mode, exam, options, cancelHref }: ExamFormProps) {
  const [state, formAction] = useActionState(saveExamAction, initialFormState);

  const defaultYearId = exam?.academic_year_id ?? options.currentYear?.id ?? "";

  return (
    <form action={formAction} className="space-y-4">
      {mode === "edit" && exam ? <input type="hidden" name="id" value={exam.id} /> : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <SelectField
          name="academic_year_id"
          label="Academic year"
          required
          defaultValue={defaultYearId}
          options={options.years.map((year) => ({ value: year.id, label: year.name }))}
        />
        <TextField
          name="name"
          label="Exam name"
          required
          maxLength={160}
          placeholder="Term 1 unit test"
          defaultValue={exam?.name ?? ""}
        />
        <SelectField
          name="exam_type"
          label="Exam type"
          required
          defaultValue={exam?.exam_type ?? "unit"}
          options={EXAM_TYPES.map((type) => ({
            value: type,
            label: EXAM_TYPE_LABELS[type],
          }))}
        />
        <TextField
          name="starts_on"
          label="Start date"
          required
          type="date"
          defaultValue={exam?.starts_on ?? ""}
        />
        <TextField
          name="ends_on"
          label="End date"
          required
          type="date"
          defaultValue={exam?.ends_on ?? ""}
        />
        <div className="flex items-end pb-1.5">
          <CheckboxField
            name="publish"
            label="Publish to students and guardians"
            hint="Unpublished exams stay visible to staff only."
            defaultChecked={Boolean(exam?.published_at)}
          />
        </div>
      </div>

      <TextareaField
        name="description"
        label="Description"
        hint="Optional. Add the syllabus scope or instructions for staff."
        defaultValue={exam?.description ?? ""}
      />

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton>
          {mode === "create" ? "Create exam" : "Save exam"}
        </SubmitButton>
        {cancelHref ? (
          <Button type="button" variant="outline" asChild>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
