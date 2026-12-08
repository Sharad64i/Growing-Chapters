"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { setTeacherStatusAction } from "@/features/teachers/server/actions";
import { TEACHER_STATUS_LABELS } from "@/features/teachers/schemas/teacher";
import { initialFormState } from "@/lib/form-state";
import type { TeacherStatus } from "@/types/database";

const statuses: TeacherStatus[] = ["active", "on_leave", "inactive"];

export function TeacherStatusForm({
  teacherId,
  currentStatus,
}: {
  teacherId: string;
  currentStatus: TeacherStatus;
}) {
  const [state, formAction] = useActionState(
    setTeacherStatusAction,
    initialFormState,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {statuses.map((status) => (
          <form key={status} action={formAction}>
            <input type="hidden" name="id" value={teacherId} />
            <input type="hidden" name="status" value={status} />
            <SubmitButton
              variant={currentStatus === status ? "default" : "outline"}
              disabled={currentStatus === status}
            >
              {TEACHER_STATUS_LABELS[status]}
            </SubmitButton>
          </form>
        ))}
      </div>
      <FormMessage state={state} />
    </div>
  );
}
