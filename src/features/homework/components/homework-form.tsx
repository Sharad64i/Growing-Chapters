"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import {
  CheckboxField,
  FormMessage,
  SelectField,
  TextField,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { saveHomeworkAction } from "@/features/homework/server/actions";
import type {
  HomeworkOptions,
  HomeworkRecord,
} from "@/features/homework/server/queries";
import { initialFormState } from "@/lib/form-state";
import { formatFileSize, MAX_UPLOAD_BYTES } from "@/lib/files";

type HomeworkFormProps = {
  mode: "create" | "edit";
  homework?: HomeworkRecord | null;
  options: HomeworkOptions;
  cancelHref: string;
};

function toLocalInput(value: string | null): string {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (part: number) => String(part).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function HomeworkForm({
  mode,
  homework,
  options,
  cancelHref,
}: HomeworkFormProps) {
  const [state, formAction] = useActionState(saveHomeworkAction, initialFormState);

  const [yearId, setYearId] = useState(
    homework?.academic_year_id ?? options.currentYear?.id ?? "",
  );
  const [classId, setClassId] = useState(homework?.class_id ?? "");
  const [sectionId, setSectionId] = useState(homework?.section_id ?? "");

  const sections = options.sections.filter(
    (section) =>
      (!classId || section.class_id === classId) &&
      (!yearId || section.academic_year_id === yearId),
  );

  return (
    <form action={formAction} className="space-y-4">
      {homework ? <input type="hidden" name="id" value={homework.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="academic_year_id"
          label="Academic year"
          required
          value={yearId}
          onChange={(event) => {
            setYearId(event.target.value);
            setSectionId("");
          }}
          options={options.years.map((year) => ({ value: year.id, label: year.name }))}
        />
        <SelectField
          name="class_id"
          label="Class"
          required
          value={classId}
          onChange={(event) => {
            setClassId(event.target.value);
            setSectionId("");
          }}
          emptyLabel={options.classes.length === 0 ? "No classes available" : "Select a class"}
          disabled={options.classes.length === 0}
          options={options.classes.map((row) => ({
            value: row.id,
            label: `${row.level} · ${row.name}`,
          }))}
        />
        <SelectField
          name="section_id"
          label="Section"
          value={sectionId}
          onChange={(event) => setSectionId(event.target.value)}
          emptyLabel={classId ? "Whole class" : "Select a class first"}
          disabled={!classId}
          hint="Leave empty to set homework for every section in the class."
          options={sections.map((section) => ({
            value: section.id,
            label: section.name,
          }))}
        />
        <SelectField
          name="subject_id"
          label="Subject"
          defaultValue={homework?.subject_id ?? ""}
          emptyLabel="Not subject specific"
          options={options.subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.code} · ${subject.name}`,
          }))}
        />
        <TextField
          name="title"
          label="Title"
          required
          maxLength={160}
          defaultValue={homework?.title ?? ""}
          placeholder="For example: Fractions worksheet, questions 1-10"
          hint="Students see this as the homework heading."
        />
        <TextField
          name="due_at"
          label="Due date"
          type="datetime-local"
          defaultValue={toLocalInput(homework?.due_at ?? null)}
          hint="Optional. Shown to students and guardians."
        />
      </div>

      <TextareaField
        name="description"
        label="Instructions"
        required
        defaultValue={homework?.description ?? ""}
        placeholder="Explain what students need to do and how it will be checked."
        rows={5}
      />

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="field-file">
          Attachment
        </label>
        <input
          id="field-file"
          name="file"
          type="file"
          accept="application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/png,image/jpeg,image/webp"
          className="block w-full cursor-pointer rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-sm file:font-medium"
          aria-describedby="field-file-hint"
        />
        <p id="field-file-hint" className="text-xs text-muted-foreground">
          {homework?.attachment_path
            ? `Current file: ${homework.attachment_name ?? "attachment"}${
                homework.attachment_size ? ` (${formatFileSize(homework.attachment_size)})` : ""
              }. Choose a new file to replace it.`
            : `Optional. Up to ${formatFileSize(MAX_UPLOAD_BYTES)}.`}
        </p>
      </div>

      <CheckboxField
        name="publish"
        label="Publish to students and guardians now"
        hint="Unpublished homework stays visible to you and school managers only."
        defaultChecked={homework ? homework.published_at !== null : true}
      />

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>
          {mode === "create" ? "Publish homework" : "Save changes"}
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
