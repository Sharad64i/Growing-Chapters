import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TimetableWeekGrid } from "@/features/timetable/components/timetable-week";
import { listStudentAttendanceStudents } from "@/features/attendance/server/queries";
import { getStudentTimetable } from "@/features/timetable/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { DAY_OF_WEEK_LABELS } from "@/features/timetable/schemas/timetable";

export const metadata: Metadata = {
  title: "My timetable",
};

export const instant = false;

function todayDayOfWeek(): number {
  const now = new Date();
  return (now.getDay() + 6) % 7 + 1;
}

function firstParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  const entry = Array.isArray(value) ? value[0] : value;
  const trimmed = entry?.trim();
  return trimmed ? trimmed : undefined;
}

export default async function StudentTimetablePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("student");

  const params = await searchParams;
  const requestedDay = firstParam(params, "day");
  const dayOfWeek = requestedDay ? Number(requestedDay) : todayDayOfWeek();

  const student = await listStudentAttendanceStudents();

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="My learning" title="My timetable" />
        <SectionCard title="No student record linked">
          <EmptyState
            icon={CalendarDays}
            title="No student record linked"
            description="Your timetable appears here once your student record is linked to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const timetable = await getStudentTimetable(student.id);

  const entries = timetable?.entries ?? [];
  const todayEntries = entries.filter((entry) => entry.day_of_week === dayOfWeek);
  const weekDays = [...new Set(entries.map((entry) => entry.day_of_week))].sort(
    (a, b) => a - b,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="My timetable"
        description={`Your weekly and daily schedule for ${student.className ?? "your class"}${
          student.sectionName ? ` · Section ${student.sectionName}` : ""
        }.`}
      />

      <SectionCard
        title="Weekly timetable"
        description="Resolved through your active academic enrolment."
      >
        {entries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No timetable published"
            description="Your weekly timetable appears once the school publishes timetable entries for your class."
          />
        ) : (
          <TimetableWeekGrid entries={entries} todayDayOfWeek={dayOfWeek} days={weekDays} />
        )}

        {weekDays.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {weekDays.map((day) => (
              <Button
                key={day}
                variant={day === dayOfWeek ? "default" : "outline"}
                size="sm"
                asChild
              >
                <Link href={`/dashboard/student/timetable?day=${day}`}>
                  {DAY_OF_WEEK_LABELS[day] ?? `Day ${day}`}
                </Link>
              </Button>
            ))}
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/student/timetable">This week</Link>
            </Button>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Today's timetable"
        description={dayOfWeek ? DAY_OF_WEEK_LABELS[dayOfWeek] ?? `Day ${dayOfWeek}` : undefined}
      >
        {todayEntries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No classes scheduled"
            description="Nothing is scheduled for you on this day."
          />
        ) : (
          <TimetableWeekGrid entries={todayEntries} todayDayOfWeek={dayOfWeek} days={[dayOfWeek]} />
        )}
      </SectionCard>
    </div>
  );
}
