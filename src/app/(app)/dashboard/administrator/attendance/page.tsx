import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { SelectField, TextField } from "@/components/shared/form-controls";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import { parseAttendanceFilters } from "@/features/attendance/server/filters";
import { getAdminAttendanceOverview } from "@/features/attendance/server/queries";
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

export const metadata: Metadata = { title: "Attendance" };
export const instant = false;

export default async function AdminAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const parsed = parseAttendanceFilters(await searchParams);
  const firstPass = await getAdminAttendanceOverview(parsed);
  const activeYearId =
    parsed.academicYearId ??
    firstPass.options.currentYear?.id;
  const data =
    activeYearId === parsed.academicYearId
      ? firstPass
      : await getAdminAttendanceOverview({ ...parsed, academicYearId: activeYearId });

  const { sessions, records, counts, options } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="School"
        title="Attendance"
        description="School-wide attendance overview, filters and authorised corrections."
      />

      <form
        method="get"
        className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2 xl:grid-cols-6"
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
          defaultValue={parsed.classId}
          options={options.classes.map((entry) => ({
            value: entry.id,
            label: entry.name,
          }))}
        />
        <SelectField
          name="sectionId"
          label="Section"
          emptyLabel="All sections"
          defaultValue={parsed.sectionId}
          options={options.sections.map((section) => ({
            value: section.id,
            label: `${
              options.classes.find((entry) => entry.id === section.class_id)
                ?.name ?? "Class"
            } · ${section.name}`,
          }))}
        />
        <TextField
          name="date"
          label="Exact date"
          type="date"
          defaultValue={parsed.date}
        />
        <TextField
          name="fromDate"
          label="From"
          type="date"
          defaultValue={parsed.fromDate}
        />
        <TextField
          name="toDate"
          label="To"
          type="date"
          defaultValue={parsed.toDate}
        />
        <div className="flex items-end gap-2 md:col-span-2 xl:col-span-6">
          <Button type="submit">Apply filters</Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/attendance">Reset</Link>
          </Button>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SectionCard title="Sessions">
          <p className="text-2xl font-semibold">{sessions.length}</p>
          <p className="text-xs text-muted-foreground">Matching attendance sessions</p>
        </SectionCard>
        <SectionCard title="Attendance rate">
          <p className="text-2xl font-semibold">
            {counts.rate !== null ? `${counts.rate}%` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            {counts.marked > 0
              ? `${counts.present + counts.late} attended of ${counts.marked} marked records`
              : "No marked records"}
          </p>
        </SectionCard>
        <SectionCard title="Present / absent">
          <p className="text-2xl font-semibold">
            {counts.present} / {counts.absent}
          </p>
          <p className="text-xs text-muted-foreground">
            {counts.late} late · {counts.excused} excused
          </p>
        </SectionCard>
        <SectionCard title="Not marked">
          <p className="text-2xl font-semibold">{counts.not_marked}</p>
          <p className="text-xs text-muted-foreground">
            Never counted as absent
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="Attendance sessions"
        description="Open a session to review records, correct authorised entries and manage subject-teacher access."
      >
        {sessions.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No attendance sessions found"
            description="No sessions match these filters. Class teachers start attendance from their portal."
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
                  <TableHead>Present</TableHead>
                  <TableHead>Absent</TableHead>
                  <TableHead>Not marked</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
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
                      <Badge
                        variant={session.status === "submitted" ? "default" : "outline"}
                      >
                        {session.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{session.counts.present}</TableCell>
                    <TableCell>{session.counts.absent}</TableCell>
                    <TableCell>{session.counts.not_marked}</TableCell>
                    <TableCell>
                      {session.counts.rate !== null ? `${session.counts.rate}%` : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link
                          href={`/dashboard/administrator/attendance/${session.id}`}
                        >
                          Review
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
        title="Attendance records"
        description="Student-level records for the selected filters."
      >
        {records.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No attendance records found"
            description="Records appear once attendance has been saved for the matching sessions."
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
                  <TableHead className="text-right">Session</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.attendance_date}</TableCell>
                    <TableCell className="font-medium">
                      {record.studentName}
                      <span className="block font-mono text-xs text-muted-foreground">
                        {record.admissionNumber}
                      </span>
                    </TableCell>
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
                    <TableCell className="text-right">
                      {record.session_id ? (
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            href={`/dashboard/administrator/attendance/${record.session_id}`}
                          >
                            Review
                          </Link>
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Legacy</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <SectionCard title="How attendance works" description="Permission rules enforced in the database.">
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>
            <span className="font-medium text-foreground">Class teachers</span> take
            daily attendance for their assigned class and section.
          </li>
          <li>
            <span className="font-medium text-foreground">Subject teachers</span> do
            not receive daily attendance access automatically. Authorise them for a
            specific session from that session&apos;s review page.
          </li>
          <li>
            <span className="font-medium text-foreground">Corrections</span> keep the
            previous status and note in an append-only history.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
