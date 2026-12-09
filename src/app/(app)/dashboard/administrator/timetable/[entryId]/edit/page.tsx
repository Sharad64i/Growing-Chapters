import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TimetableEntryForm } from "@/features/timetable/components/timetable-entry-form";
import { getTimetableEntryById, getTimetableOptions } from "@/features/timetable/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit timetable entry",
};

export const instant = false;

export default async function AdminTimetableEntryEditPage({
  params,
}: {
  params: Promise<{ entryId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { entryId } = await params;
  const [entry, options] = await Promise.all([
    getTimetableEntryById(entryId),
    getTimetableOptions(),
  ]);

  if (!entry) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Academics"
          title="Timetable entry"
          description="This timetable entry could not be found."
        />
        <SectionCard title="Not found">
          <Button asChild>
            <Link href="/dashboard/administrator/timetable">
              <ArrowLeft className="size-4" aria-hidden />
              Back to timetable
            </Link>
          </Button>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Edit timetable entry"
        description={`${entry.className}${entry.sectionName ? ` · Section ${entry.sectionName}` : ""} · ${entry.subjectName} · Period ${entry.period_number}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/timetable">
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Timetable entry"
        description="Update the period details and save. Conflict checks run on every save."
      >
        <TimetableEntryForm mode="edit" entry={entry} options={options} />
      </SectionCard>
    </div>
  );
}
