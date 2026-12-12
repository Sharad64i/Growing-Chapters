"use client";

import { useActionState } from "react";
import { acceptAiFeedbackAction, draftEvaluationFeedbackAction, saveQuestionEvaluationAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import type { ExamQuestionEvaluationRow, ExamQuestionRow } from "@/types/database";

export function QuestionEvaluationForm({
  examId,
  scheduleId,
  studentId,
  question,
  evaluation,
  counted,
}: {
  examId: string;
  scheduleId: string;
  studentId: string;
  question: ExamQuestionRow;
  evaluation: ExamQuestionEvaluationRow | null;
  counted: boolean;
}) {
  const [state, formAction] = useActionState(saveQuestionEvaluationAction, initialFormState);
  const [aiState, aiAction] = useActionState(draftEvaluationFeedbackAction, initialFormState);
  const [decisionState, decisionAction] = useActionState(acceptAiFeedbackAction, initialFormState);
  return (
    <div className="space-y-2 rounded-md border border-border p-3">
      <form action={formAction} className="grid gap-2 md:grid-cols-4">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <input type="hidden" name="student_id" value={studentId} />
        <input type="hidden" name="question_id" value={question.id} />
        <input type="hidden" name="existing_marks" value={evaluation?.awarded_marks ?? ""} />
        <div className="md:col-span-4">
          <p className="text-sm font-medium">Q{question.question_number}{question.sub_question_label ?? ""} <span className="text-muted-foreground">/ {question.max_marks}</span> {!counted ? <span className="text-xs text-amber-700">(ignored by choice rule)</span> : null}</p>
          <p className="text-xs text-muted-foreground">{question.prompt_text}</p>
        </div>
        <Input name="awarded_marks" type="number" min={0} max={question.max_marks} step="0.5" defaultValue={evaluation?.awarded_marks ?? ""} aria-label={`Marks for Q${question.question_number}`} placeholder="Marks" />
        <select name="status" defaultValue={evaluation?.status ?? "pending"} className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm" aria-label={`Status for Q${question.question_number}`}>
          <option value="pending">Pending</option>
          <option value="marked">Marked</option>
          <option value="needs_manual_review">Needs manual review</option>
          <option value="not_started">Not started</option>
        </select>
        <Input name="teacher_comment" defaultValue={evaluation?.teacher_comment ?? ""} aria-label={`Comment for Q${question.question_number}`} placeholder="Teacher comment" />
        <Input name="reason" aria-label={`Reason for marks change Q${question.question_number}`} placeholder="Reason for change (if editing)" />
        <textarea name="what_was_correct" defaultValue={evaluation?.what_was_correct ?? ""} placeholder="What was correct" aria-label={`Correct for Q${question.question_number}`} className="min-h-16 rounded-lg border border-input bg-transparent px-3 py-2 text-sm md:col-span-2" />
        <textarea name="what_was_wrong" defaultValue={evaluation?.what_was_wrong ?? ""} placeholder="What was wrong / missing" aria-label={`Wrong for Q${question.question_number}`} className="min-h-16 rounded-lg border border-input bg-transparent px-3 py-2 text-sm md:col-span-2" />
        <textarea name="how_to_improve" defaultValue={evaluation?.how_to_improve ?? ""} placeholder="How to improve / topic to revise" aria-label={`Improve for Q${question.question_number}`} className="min-h-16 rounded-lg border border-input bg-transparent px-3 py-2 text-sm md:col-span-3" />
        <div className="flex items-end"><SubmitButton size="sm">Save</SubmitButton></div>
        <div className="md:col-span-4"><FormMessage state={state} /></div>
      </form>

      <div className="rounded-md bg-muted/20 p-3 space-y-2">
        <p className="text-xs font-medium text-muted-foreground">AI assistance (teacher reviews before finalizing)</p>
        {evaluation?.ai_feedback ? (
          <div className="text-xs space-y-1">
            <p><span className="font-medium">Suggested marks:</span> {evaluation.ai_suggested_marks ?? "—"} / {question.max_marks} · <span className="font-medium">Confidence:</span> {evaluation.ai_confidence ?? "—"} · <span className="font-medium">Status:</span> {evaluation.ai_status ?? "draft"}</p>
            <p className="whitespace-pre-wrap">{evaluation.ai_feedback}</p>
          </div>
        ) : <p className="text-xs text-muted-foreground">No AI draft yet. Provide student answer text/transcript and draft feedback.</p>}
        <form action={aiAction} className="grid gap-2 md:grid-cols-4 items-end">
          <input type="hidden" name="exam_id" value={examId} />
          <input type="hidden" name="exam_schedule_id" value={scheduleId} />
          <input type="hidden" name="student_id" value={studentId} />
          <input type="hidden" name="question_id" value={question.id} />
          <textarea name="student_answer_text" placeholder="Student answer text/transcript (optional; if unreadable AI will mark Needs manual review)" className="min-h-16 rounded-lg border border-input bg-transparent px-3 py-2 text-sm md:col-span-3" aria-label={`Student answer text for Q${question.question_number}`} />
          <div className="space-y-2">
            <SubmitButton variant="outline" size="sm">Draft AI feedback</SubmitButton>
            <FormMessage state={aiState} />
          </div>
        </form>
        <form action={decisionAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="exam_id" value={examId} />
          <input type="hidden" name="exam_schedule_id" value={scheduleId} />
          <input type="hidden" name="student_id" value={studentId} />
          <input type="hidden" name="question_id" value={question.id} />
          <select name="decision" className="h-8 rounded-lg border border-input bg-transparent px-2 text-xs" aria-label="AI feedback decision">
            <option value="accepted">Accept</option>
            <option value="edited">Edited</option>
            <option value="rejected">Reject</option>
          </select>
          <SubmitButton variant="ghost" size="sm">Save AI decision</SubmitButton>
          <FormMessage state={decisionState} />
        </form>
      </div>
    </div>
  );
}
