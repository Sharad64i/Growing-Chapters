"use client";

import { useActionState } from "react";
import { createRecheckRequestAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";

export function RecheckRequestForm({ examId, scheduleId, questionId, existing }: { examId: string; scheduleId: string; questionId: string; existing?: { status: string; reason: string; teacher_reply: string | null } | null }) {
  const [state, formAction] = useActionState(createRecheckRequestAction, initialFormState);
  if (existing) {
    return (
      <div className="rounded-md border border-border bg-muted/20 p-3 text-sm">
        <p className="font-medium">Recheck request: {existing.status}</p>
        <p className="text-muted-foreground mt-1">Reason: {existing.reason}</p>
        {existing.teacher_reply ? <p className="mt-1">Teacher reply: {existing.teacher_reply}</p> : null}
      </div>
    );
  }
  return (
    <form action={formAction} className="space-y-2 rounded-md border border-border p-3">
      <input type="hidden" name="exam_id" value={examId} />
      <input type="hidden" name="exam_schedule_id" value={scheduleId} />
      <input type="hidden" name="question_id" value={questionId} />
      <label className="text-sm font-medium block">Request recheck</label>
      <textarea name="reason" required minLength={5} maxLength={2000} placeholder="Explain why you want this question rechecked" className="min-h-16 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm" aria-label="Recheck reason" />
      <SubmitButton variant="outline" size="sm">Submit recheck request</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
