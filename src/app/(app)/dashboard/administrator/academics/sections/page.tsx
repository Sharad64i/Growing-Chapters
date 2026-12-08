import type { Metadata } from "next";
import { Users } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AcademicsNav } from "@/features/academics/components/academics-nav";
import { SectionForm } from "@/features/academics/components/section-form";
import { deleteSectionAction } from "@/features/academics/server/actions";
import {
  listAcademicYears,
  listClasses,
  listSections,
} from "@/features/academics/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Sections",
};

export const instant = false;

type SectionsPageProps = {
  searchParams: Promise<{ class?: string; year?: string }>;
};

export default async function SectionsPage({ searchParams }: SectionsPageProps) {
  await requireRoleAccess("administrator");

  const params = await searchParams;
  const classId = params.class?.trim() || undefined;
  const yearId = params.year?.trim() || undefined;

  const [classes, years, sections] = await Promise.all([
    listClasses(),
    listAcademicYears(),
    listSections({ classId, academicYearId: yearId }),
  ]);

  const hasStructure = classes.length > 0 && years.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Sections"
        description="A section is a class within a specific academic year, for example Class 6 · A for 2026–27."
      />

      <AcademicsNav active="sections" />

      <SectionCard
        title="Filters"
        description="Narrow the list by class or academic year."
      >
        <form
          method="get"
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="space-y-1.5 sm:w-56">
            <label htmlFor="filter-class" className="text-sm font-medium">
              Class
            </label>
            <select
              id="filter-class"
              name="class"
              defaultValue={classId ?? ""}
              className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All classes</option>
              {classes.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:w-56">
            <label htmlFor="filter-year" className="text-sm font-medium">
              Academic year
            </label>
            <select
              id="filter-year"
              name="year"
              defaultValue={yearId ?? ""}
              className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All years</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name}
                  {year.is_current ? " (current)" : ""}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" variant="outline">
            Apply filters
          </Button>
        </form>
      </SectionCard>

      <SectionCard
        title={`${sections.length} ${sections.length === 1 ? "section" : "sections"}`}
        description="Capacity and room are optional planning fields."
      >
        <div className="space-y-3">
          {hasStructure ? (
            <Disclosure summary="Add section">
              <SectionForm mode="create" classes={classes} years={years} />
            </Disclosure>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              Add at least one class and one academic year before creating
              sections.
            </p>
          )}

          {sections.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No sections found"
              description="Create a section, or change the filters above."
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {sections.map((section) => (
                <li key={section.id}>
                  <Disclosure
                    summary={
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {section.className} · {section.name}
                        </span>
                        <Badge variant="outline">
                          {section.academicYearName}
                        </Badge>
                        {section.room ? (
                          <span className="text-xs text-muted-foreground">
                            Room {section.room}
                          </span>
                        ) : null}
                        {section.capacity ? (
                          <span className="text-xs text-muted-foreground">
                            Capacity {section.capacity}
                          </span>
                        ) : null}
                      </span>
                    }
                    className="rounded-none border-0 bg-transparent"
                  >
                    <div className="space-y-4">
                      <SectionForm
                        mode="edit"
                        section={section}
                        classes={classes}
                        years={years}
                      />
                      <div className="flex justify-end border-t border-border pt-3">
                        <DeleteForm
                          action={deleteSectionAction}
                          id={section.id}
                          label="Delete section"
                          confirmMessage={`Delete ${section.className} · ${section.name}? Enrolled students must be moved first.`}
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
  );
}
