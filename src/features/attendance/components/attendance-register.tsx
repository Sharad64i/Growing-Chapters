"use client";

import { useActionState, useMemo, useState } from "react";

import { FormMessage } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  type AttendanceStatus,
} from "@/features/attendance/schemas/attendance";
import { saveAttendanceAction } from "@/features/attendance/server/actions";
import { initialFormState } from "@/lib/form-state";

export type RegisterStudentInput = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  status: AttendanceStatus;
  note: string;
};

type AttendanceRegisterProps = {
  sessionId?: string;
  academicYearId: string;
  classId: string;
  sectionId?: string | null;
  attendanceDate: string;
  sessionLabel: string;
  className: string;
  sectionName: string | null;
  students: RegisterStudentInput[];
  sessionStatus?: "draft" | "submitted" | null;
};

const statusClasses =
  "h-9 w-full min-w-32 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function AttendanceRegister({
  sessionId,
  academicYearId,
  classId,
  sectionId,
  attendanceDate,
  sessionLabel,
  className,
  sectionName,
  students,
  sessionStatus,
}: AttendanceRegisterProps) {
  const [state, formAction] = useActionState(
    saveAttendanceAction,
    initialFormState,
  );

  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(
    () =>
      Object.fromEntries(
        students.map((student) => [student.id, student.status]),
      ),
  );
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(students.map((student) => [student.id, student.note])),
  );

  const counts = useMemo(() => {
    const result: Record<AttendanceStatus, number> = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      not_marked: 0,
    };

    for (const student of students) {
      result[statuses[student.id] ?? "not_marked"] += 1;
    }

    return result;
  }, [statuses, students]);

  function setAll(status: AttendanceStatus) {
    setStatuses(
      Object.fromEntries(students.map((student) => [student.id, status])),
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {sessionId ? <input type="hidden" name="sessionId" value={sessionId} /> : null}
      <input type="hidden" name="academic_year_id" value={academicYearId} />
      <input type="hidden" name="class_id" value={classId} />
      <input type="hidden" name="section_id" value={sectionId ?? ""} />
      <input type="hidden" name="attendance_date" value={attendanceDate} />
      <input type="hidden" name="session_label" value={sessionLabel} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <div className="text-sm">
          <p className="font-medium text-foreground">
            {className}
            {sectionName ? ` · Section ${sectionName}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {attendanceDate} · {sessionLabel}
            {sessionStatus ? ` · ${sessionStatus}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {ATTENDANCE_STATUSES.map((status) => (
            <span
              key={status}
              className="rounded-full bg-background px-2.5 py-1 ring-1 ring-border"
            >
              {ATTENDANCE_STATUS_LABELS[status]}: {counts[status]}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setAll("present")}>
          Mark all present
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setAll("absent")}>
          Mark all absent
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setAll("not_marked")}>
          Reset to not marked
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="w-44 px-4 py-3 font-medium">Attendance</th>
              <th className="px-4 py-3 font-medium">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {students.map((student) => (
              <tr key={student.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground">
                    {student.firstName} {student.lastName}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {student.admissionNumber}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <select
                    name={`status_${student.id}`}
                    value={statuses[student.id] ?? "not_marked"}
                    onChange={(event) =>
                      setStatuses((current) => ({
                        ...current,
                        [student.id]: event.target.value as AttendanceStatus,
                      }))
                    }
                    className={statusClasses}
                    aria-label={`Attendance for ${student.firstName} ${student.lastName}`}
                  >
                    {ATTENDANCE_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {ATTENDANCE_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <Input
                    name={`note_${student.id}`}
                    value={notes[student.id] ?? ""}
                    onChange={(event) =>
                      setNotes((current) => ({
                        ...current,
                        [student.id]: event.target.value,
                      }))
                    }
                    maxLength={500}
                    placeholder="Optional note"
                    aria-label={`Note for ${student.firstName} ${student.lastName}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Not marked is stored separately and is never counted as absent.
      </p>

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton name="saveMode" value="submit">
          Submit attendance
        </SubmitButton>
        <SubmitButton
          name="saveMode"
          value="draft"
          variant="outline"
          pendingLabel="Saving…"
        >
          Save draft
        </SubmitButton>
      </div>
    </form>
  );
}
