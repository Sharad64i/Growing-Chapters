"use client";

import { useActionState } from "react";
import { savePageMappingAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import type { ExamAnswerSheetPageRow, ExamAnswerSheetRow, ExamQuestionRow, StudentRow } from "@/types/database";

type Mapping = { question_id: string; student_id: string; answer_sheet_page_id: string };

export function PageMappingForm({
  examId,
  scheduleId,
  students,
  questions,
  sheets,
  pages,
  mappings,
}: {
  examId: string;
  scheduleId: string;
  students: StudentRow[];
  questions: ExamQuestionRow[];
  sheets: ExamAnswerSheetRow[];
  pages: ExamAnswerSheetPageRow[];
  mappings: Mapping[];
}) {
  const [state, formAction] = useActionState(savePageMappingAction, initialFormState);
  const pageOptions = pages.map((p) => {
    const sheet = sheets.find((s) => s.id === p.answer_sheet_id);
    const student = students.find((s) => s.id === sheet?.student_id);
    return {
      id: p.id,
      label: `${student ? `${student.first_name} ${student.last_name}` : "Student"} · ${sheet?.kind ?? "sheet"} · page ${p.page_number}`,
      studentId: sheet?.student_id ?? "",
    };
  });

  return (
    <div className="space-y-4">
      <form action={formAction} className="grid gap-3 md:grid-cols-4 items-end">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <label className="text-sm space-y-1">
          <span className="block text-muted-foreground">Student</span>
          <select name="student_id" required className="h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm" aria-label="Mapping student">
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </label>
        <label className="text-sm space-y-1">
          <span className="block text-muted-foreground">Question</span>
          <select name="question_id" required className="h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm" aria-label="Mapping question">
            <option value="">Select question</option>
            {questions.map((q) => <option key={q.id} value={q.id}>Q{q.question_number}{q.sub_question_label ?? ""}</option>)}
          </select>
        </label>
        <label className="text-sm space-y-1 md:col-span-2">
          <span className="block text-muted-foreground">Answer sheet page</span>
          <select name="answer_sheet_page_id" required className="h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm" aria-label="Answer sheet page">
            <option value="">Select page</option>
            {pageOptions.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <div className="md:col-span-4 flex items-center gap-2"><SubmitButton size="sm">Map page to question</SubmitButton><FormMessage state={state} /></div>
      </form>

      <div className="space-y-2">
        {mappings.length === 0 ? <p className="text-sm text-muted-foreground">No pages mapped yet.</p> : null}
        {mappings.map((m, i) => {
          const q = questions.find((x) => x.id === m.question_id);
          const p = pages.find((x) => x.id === m.answer_sheet_page_id);
          const sheet = sheets.find((s) => s.id === p?.answer_sheet_id);
          const student = students.find((s) => s.id === m.student_id);
          return (
            <div key={`${m.question_id}-${m.answer_sheet_page_id}-${i}`} className="text-xs text-muted-foreground rounded border border-border px-2 py-1">
              {student ? `${student.first_name} ${student.last_name}` : m.student_id} → Q{q?.question_number}{q?.sub_question_label ?? ""} → {sheet?.kind ?? "sheet"} page {p?.page_number ?? "?"}
            </div>
          );
        })}
      </div>
    </div>
  );
}
