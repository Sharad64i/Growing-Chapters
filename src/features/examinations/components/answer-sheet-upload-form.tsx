"use client";

import { useActionState } from "react";
import { uploadAnswerSheetAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

export function AnswerSheetUploadForm({ examId, scheduleId, studentId, kind }: { examId: string; scheduleId: string; studentId: string; kind: "original" | "checked" }) {
  const [state, formAction] = useActionState(uploadAnswerSheetAction, initialFormState);
  return (
    <form action={formAction} className="space-y-2 rounded-md border border-border p-2">
      <input type="hidden" name="exam_id" value={examId} />
      <input type="hidden" name="exam_schedule_id" value={scheduleId} />
      <input type="hidden" name="student_id" value={studentId} />
      <input type="hidden" name="kind" value={kind} />
      <p className="text-xs font-medium capitalize">{kind} copy</p>
      <Input name="file" type="file" accept="application/pdf,image/*" aria-label={`${kind} answer sheet`} />
      <Input name="page_count" type="number" min={1} defaultValue={1} aria-label={`${kind} page count`} />
      <SubmitButton variant="outline" size="sm">Upload {kind}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
