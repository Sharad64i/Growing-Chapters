import type { Metadata } from "next";
import { Layers } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { AcademicsNav } from "@/features/academics/components/academics-nav";
import { ClassForm } from "@/features/academics/components/class-form";
import { deleteClassAction } from "@/features/academics/server/actions";
import { listClasses } from "@/features/academics/server/queries";
import { listCampuses } from "@/features/school/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Classes",
};

export const instant = false;

export default async function ClassesPage() {
  await requireRoleAccess("administrator");

  const [classes, campuses] = await Promise.all([listClasses(), listCampuses()]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Classes"
        description="Classes 1 to 12. Each class belongs to this school and can hold sections for every academic year."
      />

      <AcademicsNav active="classes" />

      <SectionCard
        title={`${classes.length} ${classes.length === 1 ? "class" : "classes"}`}
        description="Level determines ordering and reporting. Codes are optional."
      >
        <div className="space-y-3">
          <Disclosure summary="Add class">
            <ClassForm mode="create" campuses={campuses} />
          </Disclosure>

          {classes.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No classes yet"
              description="Add Class 1 through Class 12 to start enrolling students."
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {classes.map((entry) => (
                <li key={entry.id}>
                  <Disclosure
                    summary={
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="font-medium">{entry.name}</span>
                        <Badge variant="outline">Level {entry.level}</Badge>
                        {entry.code ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {entry.code}
                          </span>
                        ) : null}
                      </span>
                    }
                    className="rounded-none border-0 bg-transparent"
                  >
                    <div className="space-y-4">
                      <ClassForm
                        mode="edit"
                        classRow={entry}
                        campuses={campuses}
                      />
                      <div className="flex justify-end border-t border-border pt-3">
                        <DeleteForm
                          action={deleteClassAction}
                          id={entry.id}
                          label="Delete class"
                          confirmMessage={`Delete ${entry.name}? Sections and students must be moved first.`}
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
