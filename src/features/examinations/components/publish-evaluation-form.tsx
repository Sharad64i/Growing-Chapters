"use client";

import { useActionState } from "react";
import { publishEvaluationAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";

export function PublishEvaluationForm({ examId, scheduleId, publishedAt }: { examId: string; scheduleId: string; publishedAt: string | null }) {
  const [state, formAction] = useActionState(publishEvaluationAction, initialFormState);
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="exam_id" value={examId} />
      <input type="hidden" name="exam_schedule_id" value={scheduleId} />
      <p className="text-sm text-muted-foreground">{publishedAt ? `Published at ${new Date(publishedAt).toLocaleString()}` : "Not published yet."}</p>
      <SubmitButton>{publishedAt ? "Republish evaluation" : "Publish evaluation"}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
