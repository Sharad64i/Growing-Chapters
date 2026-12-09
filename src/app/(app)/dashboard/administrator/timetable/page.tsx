import type { Metadata } from "next";
import Link from "next/link";
import { Plus, CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { DeleteForm } from "@/components/shared/delete-form";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TimetableEntryForm } from "@/features/timetable/components/timetable-entry-form";
import { TimetableWeekGrid } from "@/features/timetable/components/timetable-week";
import { getTimetableOptions, listTimetableEntries } from "@/features/timetable/server/queries";
import { deleteTimetableEntryAction } from "@/features/timetable/server/actions";
import { requireRoleAccess } from "@/lib/auth/guards";
import { DAY_OF_WEEK_LABELS } from "@/features/timetable/schemas/timetable";

export const metadata: Metadata = {
  title: "Timetable",
};

export const instant = false;

function firstParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  const entry = Array.isArray(value) ? value[0] : value;
  const trimmed = entry?.trim();
  return trimmed ? trimmed : undefined;
}

export default async function AdminTimetablePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const params = await searchParams;
  const academicYearId = firstParam(params, "academic_year_id");
  const classId = firstParam(params, "class_id");
  const sectionId = firstParam(params, "section_id");
  const teacherId = firstParam(params, "teacher_id");
  const dayOfWeekParam = firstParam(params, "day_of_week");
  const fromDate = firstParam(params, "from_date");
  const toDate = firstParam(params, "to_date");

  const dayOfWeek = dayOfWeekParam ? Number(dayOfWeekParam) : undefined;

  const options = await getTimetableOptions();
  const entries = await listTimetableEntries({
    academic_year_id: academicYearId,
    class_id: classId,
    section_id: sectionId,
    teacher_id: teacherId,
    day_of_week: Number.isFinite(dayOfWeek) ? dayOfWeek : undefined,
    from_date: fromDate,
    to_date: toDate,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Timetable"
        description="Create class and section timetable entries, review weekly coverage and manage teacher access."
        actions={
          <Button asChild>
            <Link href="/dashboard/administrator/timetable/new">
              <Plus className="size-4" aria-hidden />
              Add timetable entry
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Create timetable entry"
        description="One row equals one period for one class, section and subject."
      >
        <TimetableEntryForm mode="create" options={options} />
      </SectionCard>

      <SectionCard
        title="Timetable entries"
        description="Existing entries can be edited or removed. Conflicts are validated on save."
      >
        {entries.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No timetable entries yet"
            description="Create the first timetable entry for this academic year and class."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {DAY_OF_WEEK_LABELS[entry.day_of_week] ?? `Day ${entry.day_of_week}`}
                    </TableCell>
                    <TableCell>{entry.period_number}</TableCell>
                    <TableCell>
                      <div className="font-medium">{entry.subjectName}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {entry.subjectCode}
                      </div>
                    </TableCell>
                    <TableCell>{entry.teacherName}</TableCell>
                    <TableCell>
                      {entry.className}
                      {entry.sectionName ? ` · ${entry.sectionName}` : ""}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {String(entry.start_time)} – {String(entry.end_time)}
                    </TableCell>
                    <TableCell>{entry.room ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/dashboard/administrator/timetable/${entry.id}/edit`}>Edit</Link>
                        </Button>
                        <DeleteForm
                          action={deleteTimetableEntryAction}
                          id={entry.id}
                          label="Delete"
                          confirmMessage={`Delete this timetable entry for ${entry.subjectName}?`}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      {entries.length > 0 ? (
        <SectionCard
          title="Weekly timetable"
          description="Weekly period grid for the selected filters. One column per day, rows per period."
        >
          <TimetableWeekGrid
            entries={entries}
            days={[...new Set(entries.map((entry) => entry.day_of_week))].sort((a, b) => a - b)}
          />
        </SectionCard>
      ) : null}
    </div>
  );
}
