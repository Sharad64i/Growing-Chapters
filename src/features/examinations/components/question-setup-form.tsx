"use client";

import { useActionState } from "react";
import { saveExamQuestionAction, deleteExamQuestionAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ExamQuestionRow } from "@/types/database";

export function QuestionSetupForm({ examId, scheduleId, questions }: { examId: string; scheduleId: string; questions: ExamQuestionRow[] }) {
  const [state, formAction] = useActionState(saveExamQuestionAction, initialFormState);
  return (
    <div className="space-y-4">
      <form action={formAction} className="grid gap-3 md:grid-cols-3">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <Input name="display_order" type="number" min={1} defaultValue={questions.length + 1} aria-label="Display order" placeholder="Order" required />
        <Input name="question_number" type="number" min={1} defaultValue={questions.length + 1} aria-label="Question number" placeholder="Question no." required />
        <Input name="sub_question_label" aria-label="Sub-question label" placeholder="Sub-part (optional)" />
        <Input name="section_label" aria-label="Section label" placeholder="Section (optional)" />
        <Input name="max_marks" type="number" min={0.5} step="0.5" aria-label="Max marks" placeholder="Max marks" required />
        <Input name="topic" aria-label="Topic" placeholder="Topic (optional)" />
        <Input name="choice_group_key" aria-label="Choice group key" placeholder="Choice group key (optional)" />
        <Input name="choice_group_required_count" type="number" min={1} aria-label="Best count" placeholder="Best N of group" />
        <div className="md:col-span-3">
          <textarea name="prompt_text" required maxLength={5000} placeholder="Question text" aria-label="Question text" className="min-h-24 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm" />
        </div>
        <div className="md:col-span-3"><SubmitButton>Add question</SubmitButton></div>
        <div className="md:col-span-3"><FormMessage state={state} /></div>
      </form>

      <div className="space-y-2">
        {questions.map((q) => (
          <div key={q.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <div>
              <p className="font-medium">Q{q.question_number}{q.sub_question_label ?? ""} <span className="text-muted-foreground">({q.max_marks} marks)</span> {q.choice_group_key ? <span className="text-muted-foreground">· best {q.choice_group_required_count} of group {q.choice_group_key}</span> : null}</p>
              <p className="text-muted-foreground">{q.prompt_text}</p>
            </div>
            <DeleteQuestionButton examId={q.exam_id} scheduleId={q.exam_schedule_id} questionId={q.id} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DeleteQuestionButton({ examId, scheduleId, questionId }: { examId: string; scheduleId: string; questionId: string }) {
  const [state, formAction] = useActionState(deleteExamQuestionAction, initialFormState);
  return (
    <form action={formAction}>
      <input type="hidden" name="exam_id" value={examId} />
      <input type="hidden" name="exam_schedule_id" value={scheduleId} />
      <input type="hidden" name="id" value={questionId} />
      <Button type="submit" variant="ghost" size="sm">Delete</Button>
      {state.status === "error" ? <p className="text-xs text-destructive">{state.message}</p> : null}
    </form>
  );
}
