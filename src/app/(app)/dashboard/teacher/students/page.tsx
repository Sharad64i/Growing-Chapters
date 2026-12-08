import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { StudentDirectory } from "@/features/students/components/student-directory";
import { parseStudentFilters } from "@/features/students/server/filters";
import {
  getStudentFormOptions,
  listStudents,
} from "@/features/students/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "My students",
};

export const instant = false;

const BASE_PATH = "/dashboard/teacher/students";

export default async function TeacherStudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const filters = parseStudentFilters(await searchParams);

  const [page, options] = await Promise.all([
    listStudents(filters),
    getStudentFormOptions(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="My students"
        description="Find a student to review their class, guardians and academic history. Student records are read-only here."
      />

      <StudentDirectory
        page={page}
        filters={filters}
        options={options}
        basePath={BASE_PATH}
        canManage={false}
      />
    </div>
  );
}
