import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StudentDirectory } from "@/features/students/components/student-directory";
import { parseStudentFilters } from "@/features/students/server/filters";
import { getStudentFormOptions, listStudentsForTeacher } from "@/features/students/server/queries";
import { getCurrentTeacherPortalScope } from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { Users } from "lucide-react";

export const metadata: Metadata = { title: "My students" };
export const instant = false;
const BASE_PATH = "/dashboard/teacher/students";

export default async function TeacherStudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const filters = parseStudentFilters(await searchParams);
  const [scope, options] = await Promise.all([
    getCurrentTeacherPortalScope(),
    getStudentFormOptions(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="My students"
        description="Students in your assigned classes and sections. Access is limited to your assignments."
      />

      {!scope ? (
        <SectionCard title="No teacher profile linked" description="Your account is signed in, but no teacher record is linked to it yet.">
          <p className="text-sm text-muted-foreground">Ask a school administrator to link your teacher profile to your account.</p>
        </SectionCard>
      ) : !scope.hasAssignments ? (
        <EmptyState icon={Users} title="No assignments yet" description="When an administrator assigns you to classes or subjects, your students will appear here." />
      ) : scope.classSectionPairs.length === 0 ? (
        <EmptyState icon={Users} title="No class assignments" description="Subject assignments are recorded, but class/section assignments are needed to show students." />
      ) : (
        <StudentDirectory
          page={await listStudentsForTeacher(filters, { classSectionPairs: scope.classSectionPairs })}
          filters={filters}
          options={options}
          basePath={BASE_PATH}
          canManage={false}
        />
      )}
    </div>
  );
}
