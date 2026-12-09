import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck, History, ShieldCheck } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AttendanceRegister } from "@/features/attendance/components/attendance-register";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import { SessionTeacherForm } from "@/features/attendance/components/session-teacher-form";
import {
  getAdminAttendanceSession,
  getAttendanceRegister,
} from "@/features/attendance/server/queries";
import { revokeSessionTeacherAction } from "@/features/attendance/server/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Attendance session" };
export const instant = false;

export default async function AdminAttendanceSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { sessionId } = await params;
  const [detail, register] = await Promise.all([
    getAdminAttendanceSession(sessionId),
    getAttendanceRegister({
      sessionId,
      academicYearId: "",
      classId: "",
      attendanceDate: "",
      sessionLabel: "Daily",
    }),
  ]);

  if (!detail) notFound();

  const { session, history, teachers, authorisedTeachers } = detail;
  const authorisedIds = new Set(authorisedTeachers.map((teacher) => teacher.id));
  const availableTeachers = teachers.filter(
    (teacher) => !authorisedIds.has(teacher.id),
  );
  const students =
    register?.students.map((student) => ({
      id: student.id,
      firstName: student.first_name,
      lastName: student.last_name,
      admissionNumber: student.admission_number,
      status: student.attendance?.status ?? ("not_marked" as const),
      note: student.attendance?.note ?? "",
    })) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Attendance"
        title={`${session.className}${
          session.sectionName ? ` · Section ${session.sectionName}` : ""
        }`}
        description={`${session.attendance_date} · ${session.session_label} · ${session.academicYearName}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/attendance">
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SectionCard title="Session status">
          <p className="text-lg font-semibold capitalize">{session.status}</p>
          <p className="text-xs text-muted-foreground">
            {session.submitted_at
              ? `Submitted ${new Date(session.submitted_at).toLocaleString()}`
              : "Not submitted yet"}
          </p>
        </SectionCard>
        <SectionCard title="Attendance rate">
          <p className="text-2xl font-semibold">
            {session.counts.rate !== null ? `${session.counts.rate}%` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            {session.counts.present + session.counts.late} attended of{" "}
            {session.counts.marked} marked
          </p>
        </SectionCard>
        <SectionCard title="Status counts">
          <p className="text-lg font-semibold">
            {session.counts.present} present · {session.counts.absent} absent
          </p>
          <p className="text-xs text-muted-foreground">
            {session.counts.late} late · {session.counts.excused} excused
          </p>
        </SectionCard>
        <SectionCard title="Not marked">
          <p className="text-2xl font-semibold">{session.counts.not_marked}</p>
          <p className="text-xs text-muted-foreground">Never counted as absent</p>
        </SectionCard>
      </div>

      <SectionCard
        title="Correction register"
        description="School administrators can correct any record. Every change is written to the audit history below."
      >
        {students.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No students in this session"
            description="Students must be enrolled in the session class and section."
          />
        ) : (
          <AttendanceRegister
            key={session.id}
            sessionId={session.id}
            academicYearId={session.academic_year_id}
            classId={session.class_id}
            sectionId={session.section_id}
            attendanceDate={session.attendance_date}
            sessionLabel={session.session_label}
            className={session.className}
            sectionName={session.sectionName}
            sessionStatus={session.status}
            students={students}
          />
        )}
      </SectionCard>

      <SectionCard
        title="Subject teacher access"
        description="Daily attendance is only available to class teachers unless explicitly granted here."
      >
        <div className="space-y-4">
          <SessionTeacherForm sessionId={session.id} teachers={availableTeachers} />

          {authorisedTeachers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No additional teachers are authorised for this session.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {authorisedTeachers.map((teacher) => (
                <li
                  key={teacher.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <ShieldCheck className="size-4 text-muted-foreground" aria-hidden />
                    {teacher.name}
                    <Badge variant="outline">Authorised</Badge>
                  </span>
                  <DeleteForm
                    action={revokeSessionTeacherAction}
                    fields={{
                      session_id: session.id,
                      teacher_id: teacher.id,
                    }}
                    label="Revoke"
                    confirmMessage={`Revoke ${teacher.name}'s access to this attendance session?`}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Correction history"
        description="Append-only audit trail of previous and new attendance values."
      >
        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No corrections yet"
            description="The first saved attendance and every later correction will appear here."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Previous</TableHead>
                  <TableHead>New</TableHead>
                  <TableHead>Note change</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {new Date(entry.changedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-medium">{entry.studentName}</TableCell>
                    <TableCell className="capitalize">{entry.action}</TableCell>
                    <TableCell>
                      {entry.previousStatus ? (
                        <AttendanceStatusBadge status={entry.previousStatus} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {entry.newStatus ? (
                        <AttendanceStatusBadge status={entry.newStatus} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-64 text-xs text-muted-foreground">
                      {entry.previousNote || "—"} → {entry.newNote || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
