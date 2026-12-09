import type { Metadata } from "next";
import { CalendarCheck, CalendarDays, TrendingUp } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import {
  getAttendanceOptions,
  getStudentAttendanceOverview,
  listStudentAttendanceStudents,
} from "@/features/attendance/server/queries";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "My attendance" };
export const instant = false;

export default async function StudentAttendancePage() {
  await requireRoleAccess("student");

  const [student, options] = await Promise.all([
    listStudentAttendanceStudents(),
    getAttendanceOptions(),
  ]);

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="My learning" title="My attendance" />
        <SectionCard title="No student record linked">
          <EmptyState
            icon={CalendarCheck}
            title="Your student profile is not linked"
            description="Ask a school administrator to link your student record to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const overview = await getStudentAttendanceOverview(student.id, {
    academicYearId: options.currentYear?.id,
  });
  const { counts, months, records } = overview;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="My attendance"
        description={`${student.className ?? "Class not assigned"}${
          student.sectionName ? ` · Section ${student.sectionName}` : ""
        } · ${options.currentYear?.name ?? "Current academic year"}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SectionCard title="Attendance rate">
          <p className="text-2xl font-semibold">
            {counts.rate !== null ? `${counts.rate}%` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            {counts.marked > 0
              ? `${counts.present + counts.late} of ${counts.marked} marked sessions attended`
              : "No marked sessions yet"}
          </p>
        </SectionCard>
        <SectionCard title="Present">
          <p className="text-2xl font-semibold">{counts.present}</p>
          <p className="text-xs text-muted-foreground">Sessions marked present</p>
        </SectionCard>
        <SectionCard title="Absent">
          <p className="text-2xl font-semibold">{counts.absent}</p>
          <p className="text-xs text-muted-foreground">Sessions marked absent</p>
        </SectionCard>
        <SectionCard title="Late / excused">
          <p className="text-2xl font-semibold">
            {counts.late} / {counts.excused}
          </p>
          <p className="text-xs text-muted-foreground">
            {counts.not_marked} not marked
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="Monthly summary"
        description="Attendance counts by month. Not marked is excluded from the percentage."
      >
        {months.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No monthly summary yet"
            description="Monthly attendance appears when sessions have been recorded."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Present</TableHead>
                  <TableHead>Absent</TableHead>
                  <TableHead>Late</TableHead>
                  <TableHead>Excused</TableHead>
                  <TableHead>Not marked</TableHead>
                  <TableHead>Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {months.map((month) => (
                  <TableRow key={month.month}>
                    <TableCell className="font-medium">{month.label}</TableCell>
                    <TableCell>{month.present}</TableCell>
                    <TableCell>{month.absent}</TableCell>
                    <TableCell>{month.late}</TableCell>
                    <TableCell>{month.excused}</TableCell>
                    <TableCell>{month.notMarked}</TableCell>
                    <TableCell>{month.rate !== null ? `${month.rate}%` : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Daily attendance history"
        description="Every recorded school day for the current academic year."
      >
        {records.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No attendance records yet"
            description="Your daily attendance will appear here once your class teacher records it."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      {record.attendance_date}
                    </TableCell>
                    <TableCell>{record.sessionLabel ?? "Daily"}</TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={record.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {record.note || "—"}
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
