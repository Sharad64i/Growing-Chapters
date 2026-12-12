"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { setExamPublishedAction } from "@/features/examinations/server/actions";
import { initialFormState } from "@/lib/form-state";
import { cn } from "cn";

type ExamPublishFormProps = {
  examId: string;
  published: boolean;
  className?: string;
};

export function ExamPublishForm({
  examId,
  published,
  className,
}: ExamPublishFormProps) {
  const [state, formAction] = useActionState(
    setExamPublishedAction,
    initialFormState,
  );

  return (
    <form action={formAction} className={cn("space-y-2", className)}>
      <input type="hidden" name="id" value={examId} />
      <input
        type="hidden"
        name="published"
        value={published ? "false" : "true"}
      />
      <SubmitButton
        variant={published ? "outline" : "default"}
        pendingLabel={published ? "Unpublishing…" : "Publishing…"}
      >
        {published ? "Move back to draft" : "Publish exam"}
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
