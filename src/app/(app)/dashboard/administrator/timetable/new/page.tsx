import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TimetableEntryForm } from "@/features/timetable/components/timetable-entry-form";
import { getTimetableOptions } from "@/features/timetable/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Add timetable entry",
};

export const instant = false;

export default async function AdminTimetableNewPage() {
  await requireRoleAccess("administrator");

  const options = await getTimetableOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Add timetable entry"
        description="Create a single period for a class, section and subject."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/timetable">
              Back to timetable
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Timetable entry"
        description="One row equals one period for one class, section and subject."
      >
        <TimetableEntryForm mode="create" options={options} />
      </SectionCard>
    </div>
  );
}
