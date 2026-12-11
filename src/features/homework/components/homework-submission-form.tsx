"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Download } from "lucide-react";

import {
  FormMessage,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { submitHomeworkAction } from "@/features/homework/server/actions";
import type { HomeworkSubmissionRecord } from "@/features/homework/server/queries";
import { initialFormState } from "@/lib/form-state";
import { formatFileSize, MAX_UPLOAD_BYTES } from "@/lib/files";

type HomeworkSubmissionFormProps = {
  homeworkId: string;
  submission: HomeworkSubmissionRecord | null;
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function HomeworkSubmissionForm({
  homeworkId,
  submission,
}: HomeworkSubmissionFormProps) {
  const [state, formAction] = useActionState(submitHomeworkAction, initialFormState);

  if (submission?.status === "reviewed") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">
            <CheckCircle2 className="size-3" aria-hidden />
            Reviewed
          </Badge>
          <span className="text-xs text-muted-foreground">
            Submitted {formatDateTime(submission.submitted_at)}
            {submission.reviewed_at
              ? ` · Reviewed ${formatDateTime(submission.reviewed_at)}`
              : ""}
          </span>
        </div>

        {submission.content ? (
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm whitespace-pre-wrap">
            {submission.content}
          </div>
        ) : null}

        {submission.attachment_path ? (
          <Button asChild size="sm" variant="outline">
            <Link
              href={`/files/homework-submission/${submission.id}`}
              prefetch={false}
            >
              <Download className="size-3.5" aria-hidden />
              {submission.attachment_name ?? "Your attachment"}
              {submission.attachment_size
                ? ` (${formatFileSize(submission.attachment_size)})`
                : ""}
            </Link>
          </Button>
        ) : null}

        <div className="rounded-lg border border-border px-3 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Teacher feedback
          </p>
          <p className="mt-1 text-sm whitespace-pre-wrap">
            {submission.feedback ?? "No written feedback."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="homework_id" value={homeworkId} />

      <TextareaField
        name="content"
        label="Your answer"
        defaultValue={submission?.content ?? ""}
        placeholder="Type your answer here, or attach a file below."
        rows={5}
        hint="You can write an answer, attach a file, or do both."
      />

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="field-file">
          Attach work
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
          {submission?.attachment_path
            ? `Current file: ${submission.attachment_name ?? "attachment"}. Choose a new file to replace it.`
            : `Optional. Up to ${formatFileSize(MAX_UPLOAD_BYTES)}.`}
        </p>
      </div>

      {submission ? (
        <p className="text-xs text-muted-foreground">
          You submitted on {formatDateTime(submission.submitted_at)}. Submitting
          again replaces your previous answer until a teacher reviews it.
        </p>
      ) : null}

      <FormMessage state={state} />

      <SubmitButton>
        {submission ? "Update submission" : "Submit homework"}
      </SubmitButton>
    </form>
  );
}
