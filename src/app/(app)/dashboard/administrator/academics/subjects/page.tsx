import type { Metadata } from "next";
import { BookOpen } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { AcademicsNav } from "@/features/academics/components/academics-nav";
import { SubjectForm } from "@/features/academics/components/subject-form";
import { deleteSubjectAction } from "@/features/academics/server/actions";
import { listSubjects } from "@/features/academics/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Subjects",
};

export const instant = false;

export default async function SubjectsPage() {
  await requireRoleAccess("administrator");

  const subjects = await listSubjects();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Subjects"
        description="The curriculum catalogue for this school. Codes are unique within the school."
      />

      <AcademicsNav active="subjects" />

      <SectionCard
        title={`${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"}`}
        description="Elective subjects are chosen by students; compulsory subjects apply to everyone."
      >
        <div className="space-y-3">
          <Disclosure summary="Add subject">
            <SubjectForm mode="create" />
          </Disclosure>

          {subjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subjects yet"
              description="Add the subjects taught in this school, for example Mathematics or English."
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {subjects.map((subject) => (
                <li key={subject.id}>
                  <Disclosure
                    summary={
                      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {subject.code}
                        </span>
                        <span className="font-medium">{subject.name}</span>
                        {subject.is_elective ? (
                          <Badge variant="outline">Elective</Badge>
                        ) : null}
                      </span>
                    }
                    className="rounded-none border-0 bg-transparent"
                  >
                    <div className="space-y-4">
                      <SubjectForm mode="edit" subject={subject} />
                      <div className="flex justify-end border-t border-border pt-3">
                        <DeleteForm
                          action={deleteSubjectAction}
                          id={subject.id}
                          label="Delete subject"
                          confirmMessage={`Delete ${subject.name}?`}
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
