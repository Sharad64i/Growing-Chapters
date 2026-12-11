"use client";

import { useActionState } from "react";

import {
  FormMessage,
  TextareaField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { reviewSubmissionAction } from "@/features/homework/server/actions";
import { initialFormState } from "@/lib/form-state";

type SubmissionReviewFormProps = {
  homeworkId: string;
  submissionId: string;
  studentName: string;
  feedback: string | null;
};

export function SubmissionReviewForm({
  homeworkId,
  submissionId,
  studentName,
  feedback,
}: SubmissionReviewFormProps) {
  const [state, formAction] = useActionState(reviewSubmissionAction, initialFormState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="homework_id" value={homeworkId} />
      <input type="hidden" name="submission_id" value={submissionId} />
      <TextareaField
        name="feedback"
        label={`Feedback for ${studentName}`}
        defaultValue={feedback ?? ""}
        placeholder="What went well, and what should be improved?"
        rows={3}
      />
      <FormMessage state={state} />
      <SubmitButton size="sm">
        {feedback ? "Update feedback" : "Save feedback"}
      </SubmitButton>
    </form>
  );
}
