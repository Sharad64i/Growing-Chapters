import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { TextField, SelectField } from "@/components/shared/form-controls";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import { parseAttendanceFilters } from "@/features/attendance/server/filters";
import {
  getAttendanceOptions,
  getCurrentTeacherAttendanceScope,
  listTeacherAttendanceRecords,
  listTeacherAttendanceSessions,
  listTeacherAttendanceStudents,
} from "@/features/attendance/server/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Attendance" };
export const instant = false;

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const filters = parseAttendanceFilters(await searchParams);
  const [options, scope] = await Promise.all([
    getAttendanceOptions(),
    getCurrentTeacherAttendanceScope(),
  ]);

  const activeYearId = filters.academicYearId ?? options.currentYear?.id;
  const [sessions, records, students] = await Promise.all([
    listTeacherAttendanceSessions({
      ...filters,
      academicYearId: activeYearId,
      limit: 20,
    }),
    listTeacherAttendanceRecords({
      ...filters,
      academicYearId: activeYearId,
      limit: 20,
    }),
    listTeacherAttendanceStudents(),
  ]);

  if (!scope) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Teaching"
          title="Attendance"
          description="Daily attendance for your class."
        />
        <SectionCard
          title="No teacher profile linked"
          description="Your account is signed in, but no teacher record is linked to it yet."
        >
          <p className="text-sm text-muted-foreground">
            Ask a school administrator to link your teacher profile to your
            account.
          </p>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Attendance"
        description="Take the daily register, review history and correct authorised records."
      />

      {scope.classTeacherClasses.length === 0 ? (
        <SectionCard title="Daily attendance" description="Class teacher access.">
          <EmptyState
            icon={CalendarCheck}
            title="No class teacher assignment"
            description="Daily attendance is available to class teachers. Subject teachers need explicit authorisation for a specific session."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Take attendance"
          description="Open the register for an assigned class and section."
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {scope.classTeacherClasses.map((entry) => (
              <form
                key={entry.assignmentId}
                method="get"
                action="/dashboard/teacher/attendance/register"
                className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
              >
                <input type="hidden" name="academicYearId" value={entry.academicYearId} />
                <input type="hidden" name="classId" value={entry.classId} />
                <input type="hidden" name="sectionId" value={entry.sectionId ?? ""} />
                <input type="hidden" name="sessionLabel" value="Daily" />

                <div>
                  <p className="font-medium text-foreground">
                    {entry.className}
                    {entry.sectionName ? ` · Section ${entry.sectionName}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {entry.academicYearName} · Class teacher
                  </p>
                </div>

                <Input
                  type="date"
                  name="date"
                  defaultValue={today()}
                  aria-label={`Attendance date for ${entry.className}`}
                />

                <Button type="submit" size="sm">
                  Open register
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </form>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard
        title="Attendance history"
        description="Recent submitted and draft sessions for your classes and authorised sessions."
      >
        <form
          method="get"
          className="mb-4 grid gap-3 rounded-xl border border-border bg-muted/20 p-4 md:grid-cols-2 xl:grid-cols-5"
        >
          <SelectField
            name="academicYearId"
            label="Academic year"
            emptyLabel="All years"
            defaultValue={activeYearId}
            options={options.years.map((year) => ({
              value: year.id,
              label: year.name,
            }))}
          />
          <SelectField
            name="classId"
            label="Class"
            emptyLabel="All classes"
            defaultValue={filters.classId}
            options={options.classes.map((entry) => ({
              value: entry.id,
              label: entry.name,
            }))}
          />
          <SelectField
            name="sectionId"
            label="Section"
            emptyLabel="All sections"
            defaultValue={filters.sectionId}
            options={options.sections.map((section) => ({
              value: section.id,
              label: `${
                options.classes.find((entry) => entry.id === section.class_id)
                  ?.name ?? "Class"
              } · ${section.name}`,
            }))}
          />
          <TextField
            name="fromDate"
            label="From"
            type="date"
            defaultValue={filters.fromDate}
          />
          <TextField
            name="toDate"
            label="To"
            type="date"
            defaultValue={filters.toDate}
          />
          <div className="flex items-end gap-2 md:col-span-2 xl:col-span-5">
            <Button type="submit">Apply filters</Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/teacher/attendance">Reset</Link>
            </Button>
          </div>
        </form>

        {sessions.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No attendance sessions yet"
            description="Open a register above to start recording attendance."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Marked</TableHead>
                  <TableHead className="text-right">Register</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {session.attendance_date}
                    </TableCell>
                    <TableCell>
                      {session.className}
                      {session.sectionName ? ` · ${session.sectionName}` : ""}
                    </TableCell>
                    <TableCell>{session.session_label}</TableCell>
                    <TableCell>
                      <Badge variant={session.status === "submitted" ? "default" : "outline"}>
                        {session.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {session.counts.marked}/{session.counts.total} marked
                      {session.counts.rate !== null
                        ? ` · ${session.counts.rate}%`
                        : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link
                          href={`/dashboard/teacher/attendance/register?sessionId=${session.id}`}
                        >
                          Open
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Filtered records"
        description="Daily records matching the filters, with an optional student filter."
      >
        <form
          method="get"
          className="mb-4 grid gap-3 rounded-xl border border-border bg-muted/20 p-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <input type="hidden" name="academicYearId" value={activeYearId ?? ""} />
          <input type="hidden" name="classId" value={filters.classId ?? ""} />
          <input type="hidden" name="sectionId" value={filters.sectionId ?? ""} />
          <input type="hidden" name="fromDate" value={filters.fromDate ?? ""} />
          <input type="hidden" name="toDate" value={filters.toDate ?? ""} />
          <SelectField
            name="studentId"
            label="Student"
            emptyLabel="All students"
            defaultValue={filters.studentId}
            options={students.map((student) => ({
              value: student.id,
              label: `${student.first_name} ${student.last_name}`,
            }))}
          />
          <div className="flex items-end gap-2">
            <Button type="submit">Apply student filter</Button>
          </div>
        </form>

        {records.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No attendance records"
            description="Records appear here once attendance has been saved for the selected filters."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.attendance_date}</TableCell>
                    <TableCell className="font-medium">{record.studentName}</TableCell>
                    <TableCell>
                      {record.className ?? "—"}
                      {record.sectionName ? ` · ${record.sectionName}` : ""}
                    </TableCell>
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

      {scope.authorisedSessionIds.length > 0 ? (
        <SectionCard
          title="Authorised sessions"
          description="Sessions where a school administrator explicitly granted you access."
        >
          <p className="text-sm text-muted-foreground">
            You have explicit access to {scope.authorisedSessionIds.length} attendance
            session{scope.authorisedSessionIds.length === 1 ? "" : "s"}. They appear in
            the history above.
          </p>
        </SectionCard>
      ) : (
        <SectionCard
          title="Subject teacher access"
          description="Daily attendance is not granted automatically."
        >
          <p className="text-sm text-muted-foreground">
            To take a specific session as a subject teacher, ask a school
            administrator to authorise you for that session. It will then appear
            in your history.
          </p>
        </SectionCard>
      )}
    </div>
  );
}
