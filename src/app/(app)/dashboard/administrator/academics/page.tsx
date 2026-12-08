import type { Metadata } from "next";
import { CalendarRange } from "lucide-react";

import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { AcademicsNav } from "@/features/academics/components/academics-nav";
import { AcademicYearForm } from "@/features/academics/components/academic-year-form";
import { DeleteForm } from "@/components/shared/delete-form";
import {
  deleteAcademicYearAction,
  setCurrentAcademicYearAction,
} from "@/features/academics/server/actions";
import { listAcademicYears } from "@/features/academics/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { SetCurrentYearButton } from "@/features/academics/components/set-current-year-button";

export const metadata: Metadata = {
  title: "Academic structure",
};

export const instant = false;

export default async function AcademicYearsPage() {
  await requireRoleAccess("administrator");

  const years = await listAcademicYears();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Academic structure"
        description="Academic years, classes, sections and subjects for this school."
      />

      <AcademicsNav active="structure" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <SectionCard
            title="Academic years"
            description="Each year groups the sections a student is enrolled in."
          >
            <div className="space-y-3">
              <Disclosure summary="Add academic year">
                <AcademicYearForm mode="create" />
              </Disclosure>

              {years.length === 0 ? (
                <EmptyState
                  icon={CalendarRange}
                  title="No academic years yet"
                  description="Create the first year to start building classes and sections."
                />
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {years.map((year) => (
                    <li key={year.id}>
                      <Disclosure
                        summary={
                          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                            <span className="font-medium">{year.name}</span>
                            <Badge variant="outline">{year.status}</Badge>
                            {year.is_current ? (
                              <Badge className="bg-primary/10 text-primary">
                                Current
                              </Badge>
                            ) : null}
                            <span className="text-xs font-normal text-muted-foreground">
                              {year.start_date} → {year.end_date}
                            </span>
                          </span>
                        }
                        className="rounded-none border-0 bg-transparent"
                      >
                        <div className="space-y-4">
                          <AcademicYearForm mode="edit" year={year} />
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                            {!year.is_current ? (
                              <SetCurrentYearButton
                                action={setCurrentAcademicYearAction}
                                id={year.id}
                              />
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                This is the current academic year.
                              </span>
                            )}
                            <DeleteForm
                              action={deleteAcademicYearAction}
                              id={year.id}
                              label="Delete year"
                              confirmMessage={`Delete ${year.name}? Sections in this year must be removed first.`}
                            />
                          </div>
                        </div>
                      </Disclosure>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </SectionCard>
        </div>

        <aside className="space-y-4">
          <SectionCard
            title="How this works"
            description="A short guide to the structure."
          >
            <ol className="space-y-3 text-sm text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">
                  1. Academic year
                </span>{" "}
                — the time range everything else belongs to.
              </li>
              <li>
                <span className="font-medium text-foreground">2. Class</span> —
                a level from Class 1 to Class 12.
              </li>
              <li>
                <span className="font-medium text-foreground">3. Section</span>{" "}
                — a class within a year, for example Class 6 · A.
              </li>
              <li>
                <span className="font-medium text-foreground">4. Subject</span>{" "}
                — the curriculum taught across classes.
              </li>
            </ol>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
