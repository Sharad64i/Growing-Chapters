import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TimetableWeekGrid } from "@/features/timetable/components/timetable-week";
import { getCurrentTeacherTimetableContext } from "@/features/timetable/server/queries";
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

export default async function TeacherTimetablePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const params = await searchParams;
  const requestedDay = firstParam(params, "day");
  const dayOfWeek = requestedDay ? Number(requestedDay) : todayDayOfWeek();

  const context = await getCurrentTeacherTimetableContext();

  const entries = context?.entries ?? [];

  if (!context) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Teaching" title="My timetable" />
        <SectionCard title="No teacher profile linked">
          <EmptyState
            icon={CalendarDays}
            title="No teacher profile linked"
            description="Your timetable appears here once your teacher profile is linked to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const todayEntries = entries.filter((entry) => entry.day_of_week === dayOfWeek);
  const weekDays = [...new Set(entries.map((entry) => entry.day_of_week))].sort(
    (a, b) => a - b,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="My timetable"
        description="Your weekly and daily teaching schedule from your teacher assignments."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/teacher/attendance">Attendance</Link>
          </Button>
        }
      />

      <SectionCard
        title="Weekly timetable"
        description="Only entries from your actual teacher assignments are shown."
      >
        {entries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No timetable published"
            description="Your weekly timetable appears once the school publishes timetable entries for your assignments."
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
                <Link href={`/dashboard/teacher/timetable?day=${day}`}>
                  {DAY_OF_WEEK_LABELS[day] ?? `Day ${day}`}
                </Link>
              </Button>
            ))}
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/teacher/timetable">This week</Link>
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
