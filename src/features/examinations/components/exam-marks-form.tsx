"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { saveExamMarksAction } from "@/features/examinations/server/actions";
import type { ExamMarksheet } from "@/features/examinations/server/queries";
import { initialFormState } from "@/lib/form-state";

type ExamMarksFormProps = {
  marksheet: ExamMarksheet;
};

export function ExamMarksForm({ marksheet }: ExamMarksFormProps) {
  const [state, formAction] = useActionState(
    saveExamMarksAction,
    initialFormState,
  );
  const { exam, schedule, entries, enteredCount, absentCount, studentCount } =
    marksheet;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="exam_id" value={exam.id} />
      <input type="hidden" name="schedule_id" value={schedule.id} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <div className="text-sm">
          <p className="font-medium text-foreground">
            {schedule.subjectName} · {schedule.className}
            {schedule.sectionName ? ` · Section ${schedule.sectionName}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {exam.name} · Maximum {schedule.max_marks} marks
            {schedule.passing_marks != null
              ? ` · Pass ${schedule.passing_marks}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-background px-2.5 py-1 ring-1 ring-border">
            Entered: {enteredCount}/{studentCount}
          </span>
          <span className="rounded-full bg-background px-2.5 py-1 ring-1 ring-border">
            Absent: {absentCount}
          </span>
        </div>
      </div>

      {studentCount === 0 ? (
        <p className="text-sm text-muted-foreground">
          No active students are enrolled in this class and section yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="w-36 px-4 py-3 font-medium">Marks</th>
                <th className="w-28 px-4 py-3 font-medium">Absent</th>
                <th className="px-4 py-3 font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map(({ student, mark }) => {
                const name = `${student.first_name} ${student.last_name}`;

                return (
                  <tr key={student.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{name}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {student.admission_number}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Input
                        name={`marks_${student.id}`}
                        type="number"
                        min={0}
                        max={schedule.max_marks}
                        step="0.01"
                        inputMode="decimal"
                        defaultValue={mark?.marks_obtained ?? ""}
                        placeholder="—"
                        aria-label={`Marks for ${name}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name={`absent_${student.id}`}
                          defaultChecked={mark?.is_absent ?? false}
                          className="size-4 rounded border-input"
                          aria-label={`Absent for ${name}`}
                        />
                        Absent
                      </label>
                    </td>
                    <td className="px-4 py-3">
                      <Input
                        name={`remarks_${student.id}`}
                        defaultValue={mark?.remarks ?? ""}
                        maxLength={500}
                        placeholder="Optional remark"
                        aria-label={`Remarks for ${name}`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Leave both marks and absent unchecked to clear an entry. Absent
        students keep a row with no marks so the paper still counts towards
        results.
      </p>

      <FormMessage state={state} />

      <SubmitButton disabled={studentCount === 0}>Save marks</SubmitButton>
    </form>
  );
}
