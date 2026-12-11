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
import {
  STUDY_MATERIAL_TYPES,
  STUDY_MATERIAL_TYPE_HINTS,
  STUDY_MATERIAL_TYPE_LABELS,
} from "@/features/study-materials/schemas/study-material";
import { saveStudyMaterialAction } from "@/features/study-materials/server/actions";
import type {
  StudyMaterialOptions,
  StudyMaterialRecord,
} from "@/features/study-materials/server/queries";
import { initialFormState } from "@/lib/form-state";
import { formatFileSize, MAX_UPLOAD_BYTES } from "@/lib/files";
import type { StudyMaterialType } from "@/types/database";

type StudyMaterialFormProps = {
  mode: "create" | "edit";
  material?: StudyMaterialRecord | null;
  options: StudyMaterialOptions;
  cancelHref: string;
};

export function StudyMaterialForm({
  mode,
  material,
  options,
  cancelHref,
}: StudyMaterialFormProps) {
  const [state, formAction] = useActionState(
    saveStudyMaterialAction,
    initialFormState,
  );

  const defaultYearId =
    material?.academic_year_id ?? options.currentYear?.id ?? "";
  const defaultClassId = material?.class_id ?? "";
  const defaultSectionId = material?.section_id ?? "";
  const defaultType: StudyMaterialType = material?.material_type ?? "document";

  const [yearId, setYearId] = useState(defaultYearId);
  const [classId, setClassId] = useState(defaultClassId);
  const [sectionId, setSectionId] = useState(defaultSectionId);
  const [materialType, setMaterialType] = useState<StudyMaterialType>(defaultType);

  const sections = options.sections.filter(
    (section) =>
      (!classId || section.class_id === classId) &&
      (!yearId || section.academic_year_id === yearId),
  );

  const needsFile = materialType === "document" || materialType === "video";
  const isLink = materialType === "link";

  return (
    <form action={formAction} className="space-y-4">
      {material ? <input type="hidden" name="id" value={material.id} /> : null}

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
          options={options.years.map((year) => ({
            value: year.id,
            label: year.name,
          }))}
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
          hint="Leave empty to publish to every section in the class."
          options={sections.map((section) => ({
            value: section.id,
            label: section.name,
          }))}
        />
        <SelectField
          name="subject_id"
          label="Subject"
          defaultValue={material?.subject_id ?? ""}
          emptyLabel="Not subject specific"
          options={options.subjects.map((subject) => ({
            value: subject.id,
            label: `${subject.code} · ${subject.name}`,
          }))}
        />
        <SelectField
          name="material_type"
          label="Material type"
          required
          value={materialType}
          onChange={(event) =>
            setMaterialType(event.target.value as StudyMaterialType)
          }
          options={STUDY_MATERIAL_TYPES.map((type) => ({
            value: type,
            label: STUDY_MATERIAL_TYPE_LABELS[type],
          }))}
        />
        <TextField
          name="title"
          label="Title"
          required
          maxLength={160}
          defaultValue={material?.title ?? ""}
          placeholder="For example: Fractions practice worksheet"
          hint="Students see this as the material heading."
        />
      </div>

      <TextareaField
        name="description"
        label="Description"
        defaultValue={material?.description ?? ""}
        placeholder="What should students do with this material?"
        rows={4}
        hint={
          materialType === "note"
            ? "Required for a written note."
            : "Optional context, instructions or a summary."
        }
      />

      {isLink ? (
        <TextField
          name="external_url"
          label="Web address"
          type="url"
          required
          defaultValue={material?.external_url ?? ""}
          placeholder="https://example.com/resource"
          hint="Only http and https links are accepted."
        />
      ) : null}

      {needsFile ? (
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="field-file">
            {materialType === "video" ? "Video file" : "Document"}
            {!material?.storage_path ? (
              <span className="text-destructive" aria-hidden>
                *
              </span>
            ) : null}
          </label>
          <input
            id="field-file"
            name="file"
            type="file"
            accept={
              materialType === "video"
                ? "video/mp4,video/webm,video/quicktime"
                : "application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/png,image/jpeg,image/webp"
            }
            className="block w-full cursor-pointer rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-sm file:font-medium"
            aria-describedby="field-file-hint"
          />
          <p id="field-file-hint" className="text-xs text-muted-foreground">
            {material?.storage_path
              ? `Current file: ${material.file_name ?? "uploaded file"}${
                  material.file_size ? ` (${formatFileSize(material.file_size)})` : ""
                }. Choose a new file to replace it.`
              : `Up to ${formatFileSize(MAX_UPLOAD_BYTES)}.`}
          </p>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        {STUDY_MATERIAL_TYPE_HINTS[materialType]}
      </p>

      <CheckboxField
        name="publish"
        label="Publish to students and guardians now"
        hint="Unpublished material stays visible to you and school managers only."
        defaultChecked={material ? material.published_at !== null : true}
      />

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>
          {mode === "create" ? "Publish study material" : "Save changes"}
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
