import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TimetableWeekGrid } from "@/features/timetable/components/timetable-week";
import { getParentPortalContext } from "@/features/parents/server/queries";
import { getParentTimetable } from "@/features/timetable/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { DAY_OF_WEEK_LABELS } from "@/features/timetable/schemas/timetable";

export const metadata: Metadata = {
  title: "Attendance & timetable",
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

export default async function ParentTimetablePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("parent");

  const params = await searchParams;
  const requested = firstParam(params, "studentId");

  const portal = await getParentPortalContext();
  const children = portal?.linkedStudents ?? [];

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Progress" title="Timetable" />
        <SectionCard title="No linked children">
          <EmptyState
            icon={CalendarDays}
            title="No linked children yet"
            description="A child's timetable appears here once a verified guardian link is in place."
          />
        </SectionCard>
      </div>
    );
  }

  const selected = children.find((child) => child.id === requested) ?? children[0];
  const timetable = await getParentTimetable(selected.id);

  const entries = timetable?.entries ?? [];
  const dayOfWeek = todayDayOfWeek();
  const todayEntries = entries.filter((entry) => entry.day_of_week === dayOfWeek);
  const weekDays = [...new Set(entries.map((entry) => entry.day_of_week))].sort(
    (a, b) => a - b,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Timetable"
        description={`Daily and weekly timetable for ${selected.first_name} ${selected.last_name}`.trim()}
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
              <Link href={`/dashboard/parent/timetable?studentId=${child.id}`}>{`${child.first_name} ${child.last_name}`.trim()}</Link>
            </Button>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Weekly timetable"
        description="Resolved through the child's active academic enrolment."
      >
        {entries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No timetable published"
            description="The child's weekly timetable appears once the school publishes timetable entries."
          />
        ) : (
          <TimetableWeekGrid entries={entries} todayDayOfWeek={dayOfWeek} days={weekDays} />
        )}
      </SectionCard>

      <SectionCard
        title="Today's timetable"
        description={DAY_OF_WEEK_LABELS[dayOfWeek] ?? `Day ${dayOfWeek}`}
      >
        {todayEntries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No classes scheduled"
            description="Nothing is scheduled for this child today."
          />
        ) : (
          <TimetableWeekGrid entries={todayEntries} todayDayOfWeek={dayOfWeek} days={[dayOfWeek]} />
        )}
      </SectionCard>
    </div>
  );
}
