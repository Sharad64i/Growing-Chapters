"use client";

import { useActionState } from "react";
import { resolveRecheckRequestAction } from "@/features/examinations/server/evaluation-actions";
import { initialFormState } from "@/lib/form-state";
import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";

type Recheck = {
  id: string;
  student_id: string;
  question_id: string;
  reason: string;
  status: string;
  teacher_reply: string | null;
  created_at: string;
};

export function RecheckInbox({ examId, scheduleId, requests, studentNameById, questionLabelById }: { examId: string; scheduleId: string; requests: Recheck[]; studentNameById: Record<string, string>; questionLabelById: Record<string, string> }) {
  return (
    <div className="space-y-3">
      {requests.length === 0 ? <p className="text-sm text-muted-foreground">No recheck requests.</p> : null}
      {requests.map((r) => (
        <RecheckRow key={r.id} examId={examId} scheduleId={scheduleId} request={r} studentName={studentNameById[r.student_id] ?? r.student_id} questionLabel={questionLabelById[r.question_id] ?? r.question_id} />
      ))}
    </div>
  );
}

function RecheckRow({ examId, scheduleId, request, studentName, questionLabel }: { examId: string; scheduleId: string; request: Recheck; studentName: string; questionLabel: string }) {
  const [state, formAction] = useActionState(resolveRecheckRequestAction, initialFormState);
  return (
    <div className="rounded-lg border border-border p-3 space-y-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{studentName} · {questionLabel}</p>
        <span className="text-xs text-muted-foreground">{request.status} · {new Date(request.created_at).toLocaleString()}</span>
      </div>
      <p><span className="text-muted-foreground">Reason:</span> {request.reason}</p>
      <form action={formAction} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="exam_id" value={examId} />
        <input type="hidden" name="exam_schedule_id" value={scheduleId} />
        <input type="hidden" name="request_id" value={request.id} />
        <select name="status" defaultValue={request.status === "open" ? "under_review" : request.status} className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm" aria-label="Recheck status">
          <option value="under_review">Under review</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input name="teacher_reply" defaultValue={request.teacher_reply ?? ""} required minLength={2} placeholder="Reply / resolution note" className="h-9 min-w-[260px] flex-1 rounded-lg border border-input bg-transparent px-3 text-sm" aria-label="Teacher reply" />
        <SubmitButton size="sm">Update request</SubmitButton>
        <FormMessage state={state} />
      </form>
    </div>
  );
}
