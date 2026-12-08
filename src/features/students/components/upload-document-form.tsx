"use client";

import { useActionState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import {
  STUDENT_DOCUMENT_TYPES,
  STUDENT_DOCUMENT_TYPE_LABELS,
} from "@/features/students/schemas/student";
import { uploadDocumentAction } from "@/features/students/server/actions";
import { initialFormState } from "@/lib/form-state";

export function UploadDocumentForm({ studentId }: { studentId: string }) {
  const [state, formAction] = useActionState(
    uploadDocumentAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="student_id" value={studentId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="title"
          label="Document title"
          placeholder="Birth certificate"
          defaultValue=""
          errors={errors.title}
          required
        />
        <SelectField
          name="document_type"
          label="Document type"
          defaultValue="other"
          errors={errors.document_type}
          options={STUDENT_DOCUMENT_TYPES.map((type) => ({
            value: type,
            label: STUDENT_DOCUMENT_TYPE_LABELS[type],
          }))}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="field-file">
          File
          <span className="text-destructive" aria-hidden>
            *
          </span>
        </Label>
        <input
          id="field-file"
          name="file"
          type="file"
          required
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="block w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium"
        />
        <p className="text-xs text-muted-foreground">
          PDF, PNG, JPEG or WebP up to 25 MB. Documents are private and only
          visible to people allowed to see this student.
        </p>
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Uploading…">Upload document</SubmitButton>
    </form>
  );
}
