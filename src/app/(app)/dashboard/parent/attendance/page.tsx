import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CalendarDays, TrendingUp } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import {
  getAttendanceOptions,
  getParentAttendanceOverview,
  listParentAttendanceChildren,
} from "@/features/attendance/server/queries";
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

export default async function ParentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("parent");

  const params = await searchParams;
  const requested = String(
    Array.isArray(params.studentId) ? (params.studentId[0] ?? "") : (params.studentId ?? ""),
  ).trim();

  const [children, options] = await Promise.all([
    listParentAttendanceChildren(),
    getAttendanceOptions(),
  ]);

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Progress" title="Attendance" />
        <SectionCard title="No linked children">
          <EmptyState
            icon={CalendarCheck}
            title="No linked children yet"
            description="Attendance appears here once a verified guardian link is in place."
          />
        </SectionCard>
      </div>
    );
  }

  const selected = children.find((child) => child.id === requested) ?? children[0];
  const overview = await getParentAttendanceOverview(selected.id, {
    academicYearId: options.currentYear?.id,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Attendance"
        description={`Daily and monthly attendance for ${selected.name}.`}
      />

      <SectionCard
        title="Switch child"
        description="Only verified linked children are shown."
      >
        <div className="flex flex-wrap gap-2">
          {children.map((child) => (
            <Button
              key={child.id}
              variant={child.id === selected.id ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={`/dashboard/parent/attendance?studentId=${child.id}`}>
                {child.name}
              </Link>
            </Button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {selected.className ?? "Class not assigned"}
          {selected.sectionName ? ` · Section ${selected.sectionName}` : ""}
          {options.currentYear ? ` · ${options.currentYear.name}` : ""}
        </p>
      </SectionCard>

      {!overview ? (
        <SectionCard title="Attendance unavailable">
          <EmptyState
            icon={CalendarCheck}
            title="This child is not linked to your account"
            description="Choose one of your verified linked children above."
          />
        </SectionCard>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SectionCard title="Attendance rate">
              <p className="text-2xl font-semibold">
                {overview.counts.rate !== null ? `${overview.counts.rate}%` : "—"}
              </p>
              <p className="text-xs text-muted-foreground">
                {overview.counts.marked > 0
                  ? `${overview.counts.present + overview.counts.late} of ${overview.counts.marked} marked sessions attended`
                  : "No marked sessions yet"}
              </p>
            </SectionCard>
            <SectionCard title="Present">
              <p className="text-2xl font-semibold">{overview.counts.present}</p>
              <p className="text-xs text-muted-foreground">Sessions marked present</p>
            </SectionCard>
            <SectionCard title="Absent">
              <p className="text-2xl font-semibold">{overview.counts.absent}</p>
              <p className="text-xs text-muted-foreground">Sessions marked absent</p>
            </SectionCard>
            <SectionCard title="Late / excused">
              <p className="text-2xl font-semibold">
                {overview.counts.late} / {overview.counts.excused}
              </p>
              <p className="text-xs text-muted-foreground">
                {overview.counts.not_marked} not marked
              </p>
            </SectionCard>
          </div>

          <SectionCard
            title="Monthly summary"
            description="Attendance counts by month. Not marked is excluded from the percentage."
          >
            {overview.months.length === 0 ? (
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
                    {overview.months.map((month) => (
                      <TableRow key={month.month}>
                        <TableCell className="font-medium">{month.label}</TableCell>
                        <TableCell>{month.present}</TableCell>
                        <TableCell>{month.absent}</TableCell>
                        <TableCell>{month.late}</TableCell>
                        <TableCell>{month.excused}</TableCell>
                        <TableCell>{month.notMarked}</TableCell>
                        <TableCell>
                          {month.rate !== null ? `${month.rate}%` : "—"}
                        </TableCell>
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
            {overview.records.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No attendance records yet"
                description="Daily attendance will appear here once the class teacher records it."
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
                    {overview.records.map((record) => (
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
        </>
      )}
    </div>
  );
}
