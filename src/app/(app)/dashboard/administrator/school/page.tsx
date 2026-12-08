import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Building2, CalendarRange, Layers } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SchoolProfileForm } from "@/features/school/components/school-profile-form";
import { listCampuses, getSchoolProfile } from "@/features/school/server/queries";
import { listAcademicYears } from "@/features/academics/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "School profile",
};

export const instant = false;

export default async function SchoolSettingsPage() {
  await requireRoleAccess("administrator");

  const [school, years, campuses] = await Promise.all([
    getSchoolProfile(),
    listAcademicYears(),
    listCampuses(),
  ]);

  if (!school) {
    return (
      <EmptyState
        icon={Building2}
        title="School profile unavailable"
        description="The school could not be loaded for this account. Check your membership and try again."
      />
    );
  }

  const currentYear = years.find((year) => year.is_current) ?? years[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="School"
        title="School profile & settings"
        description="The identity, contact details and regional settings used across every workspace in this school."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/academics">
              Academic structure
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <SectionCard
          title="Profile"
          description="Visible to staff, students and families in this school."
        >
          <SchoolProfileForm school={school} />
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Current academic year"
            description="Set from the academic structure page."
          >
            {currentYear ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CalendarRange
                    className="size-4 text-muted-foreground"
                    aria-hidden
                  />
                  <p className="font-medium text-foreground">
                    {currentYear.name}
                  </p>
                  <Badge variant="outline" className="ml-auto">
                    {currentYear.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {currentYear.start_date} → {currentYear.end_date}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No academic year yet.{" "}
                <Link
                  href="/dashboard/administrator/academics"
                  className="font-medium text-primary underline underline-offset-4"
                >
                  Create the first year
                </Link>
                .
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Campuses"
            description="Physical sites belonging to this school."
          >
            {campuses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No campuses recorded. The seed creates Riverside Campus.
              </p>
            ) : (
              <ul className="space-y-2">
                {campuses.map((campus) => (
                  <li
                    key={campus.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <Building2
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <span className="truncate text-foreground">
                      {campus.name}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                      {campus.code}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Structure at a glance"
            description="Managed in the academic structure workspace."
          >
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <CalendarRange className="size-3.5" aria-hidden />
                  Academic years
                </dt>
                <dd className="font-medium text-foreground">{years.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Layers className="size-3.5" aria-hidden />
                  Campuses
                </dt>
                <dd className="font-medium text-foreground">{campuses.length}</dd>
              </div>
            </dl>
            <Button variant="outline" size="sm" className="mt-3 w-full" asChild>
              <Link href="/dashboard/administrator/academics">
                Open academic structure
              </Link>
            </Button>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
