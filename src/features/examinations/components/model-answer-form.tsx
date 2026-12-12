"use client";

import { useActionState } from "react";
import { draftModelAnswerAction, saveModelAnswerAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import type { ExamQuestionModelAnswerRow, ExamQuestionRow } from "@/types/database";

export function ModelAnswerForm({ examId, scheduleId, question, modelAnswer }: { examId: string; scheduleId: string; question: ExamQuestionRow; modelAnswer: ExamQuestionModelAnswerRow | null }) {
  const [state, formAction] = useActionState(saveModelAnswerAction, initialFormState);
  const [aiState, aiAction] = useActionState(draftModelAnswerAction, initialFormState);
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <form action={formAction} className="space-y-2">
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <input type="hidden" name="question_id" value={question.id} />
        <p className="text-sm font-medium">Q{question.question_number}{question.sub_question_label ?? ""} <span className="text-muted-foreground">({modelAnswer?.status ?? "no draft"})</span></p>
        <textarea name="draft_answer" defaultValue={modelAnswer?.draft_answer ?? ""} placeholder="Model answer" aria-label={`Model answer for Q${question.question_number}`} className="min-h-20 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm" />
        <textarea name="marking_points" defaultValue={modelAnswer?.marking_points ?? ""} placeholder="Marking points / rubric" aria-label={`Marking points for Q${question.question_number}`} className="min-h-16 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm" />
        <div className="flex flex-wrap items-center gap-2">
          <select name="status" defaultValue={modelAnswer?.status ?? "draft"} className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm" aria-label={`Status for Q${question.question_number}`}>
            <option value="draft">Draft</option>
            <option value="edited">Edited</option>
            <option value="approved">Approved</option>
          </select>
          <SubmitButton>Save model answer</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
      <form action={aiAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <input type="hidden" name="question_id" value={question.id} />
        <SubmitButton variant="outline" size="sm">Draft with AI</SubmitButton>
        <FormMessage state={aiState} />
      </form>
    </div>
  );
}
