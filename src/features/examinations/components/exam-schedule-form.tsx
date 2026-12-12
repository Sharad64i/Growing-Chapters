"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import {
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { saveExamScheduleAction } from "@/features/examinations/server/actions";
import type {
  ExamOptionSet,
  ExamScheduleWithRelations,
  ExamWithRelations,
} from "@/features/examinations/server/queries";
import { initialFormState } from "@/lib/form-state";

type ExamScheduleFormProps = {
  mode: "create" | "edit";
  exam: ExamWithRelations;
  schedule?: ExamScheduleWithRelations | null;
  options: ExamOptionSet;
  cancelHref?: string;
};

export function ExamScheduleForm({
  mode,
  exam,
  schedule,
  options,
  cancelHref,
}: ExamScheduleFormProps) {
  const [state, formAction] = useActionState(
    saveExamScheduleAction,
    initialFormState,
  );

  const defaultClassId = schedule?.class_id ?? "";
  const defaultSectionId = schedule?.section_id ?? "";
  const [selectedClassId, setSelectedClassId] = useState(defaultClassId);
  const [selectedSectionId, setSelectedSectionId] = useState(defaultSectionId);

  const sections = options.sections.filter(
    (section) =>
      (!selectedClassId || section.class_id === selectedClassId) &&
      section.academic_year_id === exam.academic_year_id,
  );

  const defaultDate = schedule?.exam_date ?? exam.starts_on;
  const defaultStart = schedule ? schedule.start_time.slice(0, 5) : "09:00";
  const defaultEnd = schedule ? schedule.end_time.slice(0, 5) : "10:30";
  const defaultMax = schedule ? String(schedule.max_marks) : "100";
  const defaultPassing =
    schedule?.passing_marks != null ? String(schedule.passing_marks) : "";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="exam_id" value={exam.id} />
      {mode === "edit" && schedule ? (
        <input type="hidden" name="id" value={schedule.id} />
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <SelectField
          name="class_id"
          label="Class"
          required
          value={selectedClassId}
          onChange={(event) => {
            setSelectedClassId(event.target.value);
            setSelectedSectionId("");
          }}
          options={options.classes.map((entry) => ({
            value: entry.id,
            label: `${entry.level} · ${entry.name}`,
          }))}
        />
        <SelectField
          name="section_id"
          label="Section"
          value={selectedSectionId}
          onChange={(event) => setSelectedSectionId(event.target.value)}
          emptyLabel="Whole class"
          hint="Leave empty for a paper taken by the whole class."
          disabled={!selectedClassId}
          options={sections.map((section) => ({
            value: section.id,
            label: section.name,
          }))}
        />
        <SelectField
          name="subject_id"
          label="Subject"
          required
          defaultValue={schedule?.subject_id ?? ""}
          options={options.subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.code} · ${subject.name}`,
          }))}
        />
        <TextField
          name="exam_date"
          label="Paper date"
          required
          type="date"
          hint={`Must fall within ${exam.starts_on} to ${exam.ends_on}`}
          defaultValue={defaultDate}
        />
        <TextField
          name="start_time"
          label="Start time"
          required
          type="time"
          defaultValue={defaultStart}
        />
        <TextField
          name="end_time"
          label="End time"
          required
          type="time"
          defaultValue={defaultEnd}
        />
        <TextField
          name="room"
          label="Room or hall"
          hint="Optional. Used to warn about double-booked rooms."
          maxLength={40}
          defaultValue={schedule?.room ?? ""}
        />
        <TextField
          name="max_marks"
          label="Maximum marks"
          required
          type="number"
          min={1}
          max={1000}
          step="0.01"
          defaultValue={defaultMax}
        />
        <TextField
          name="passing_marks"
          label="Passing marks"
          type="number"
          min={0}
          max={1000}
          step="0.01"
          hint="Optional. Reported against the maximum."
          defaultValue={defaultPassing}
        />
      </div>

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton>
          {mode === "create" ? "Add exam paper" : "Save exam paper"}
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
