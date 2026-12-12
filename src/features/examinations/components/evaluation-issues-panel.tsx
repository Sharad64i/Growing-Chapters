"use client";

import { useActionState } from "react";
import { dismissEvaluationFlagAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import type { EvaluationIssue } from "@/features/examinations/evaluation-issues";

type Dismissal = { flag_key: string; student_id: string | null; question_id: string | null; reason: string };

export function EvaluationIssuesPanel({ examId, scheduleId, issues, dismissals }: { examId: string; scheduleId: string; issues: EvaluationIssue[]; dismissals: Dismissal[] }) {
  const dismissed = new Set(dismissals.map((d) => `${d.flag_key}|${d.student_id ?? ""}|${d.question_id ?? ""}`));
  const unresolved = issues.filter((i) => !dismissed.has(`${i.key}|${i.studentId ?? ""}|${i.questionId ?? ""}`));
  const serious = unresolved.filter((i) => i.severity === "serious").length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{unresolved.length} unresolved issue(s) ({serious} serious). Serious issues block publishing unless dismissed with a reason.</p>
      {unresolved.length === 0 ? <p className="text-sm text-emerald-700">No unresolved evaluation issues detected.</p> : null}
      {unresolved.map((issue) => (
        <IssueRow key={issue.key + (issue.studentId ?? "") + (issue.questionId ?? "")} examId={examId} scheduleId={scheduleId} issue={issue} />
      ))}
      {dismissals.length > 0 ? (
        <details className="rounded-md border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Dismissed flags ({dismissals.length})</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {dismissals.map((d, i) => <li key={i}><span className="font-mono text-xs">{d.flag_key}</span> — {d.reason}</li>)}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function IssueRow({ examId, scheduleId, issue }: { examId: string; scheduleId: string; issue: EvaluationIssue }) {
  const [state, formAction] = useActionState(dismissEvaluationFlagAction, initialFormState);
  return (
    <div className="rounded-lg border border-border p-3 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{issue.title} <span className={issue.severity === "serious" ? "text-red-700 text-xs" : "text-amber-700 text-xs"}>({issue.severity})</span></p>
          <p className="text-xs text-muted-foreground">{issue.description}</p>
        </div>
      </div>
      <form action={formAction} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <input type="hidden" name="flag_key" value={issue.key} />
        <input type="hidden" name="student_id" value={issue.studentId ?? ""} />
        <input type="hidden" name="question_id" value={issue.questionId ?? ""} />
        <input name="reason" required minLength={3} maxLength={1000} placeholder="Reason to dismiss (if not fixing now)" className="h-9 min-w-[260px] flex-1 rounded-lg border border-input bg-transparent px-3 text-sm" aria-label="Dismiss reason" />
        <SubmitButton variant="outline" size="sm">Dismiss with reason</SubmitButton>
        <FormMessage state={state} />
      </form>
    </div>
  );
}
