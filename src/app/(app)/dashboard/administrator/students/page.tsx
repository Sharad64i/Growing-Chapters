import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { StudentDirectory } from "@/features/students/components/student-directory";
import { parseStudentFilters } from "@/features/students/server/filters";
import {
  getStudentFormOptions,
  listStudents,
} from "@/features/students/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Students",
};

export const instant = false;

const BASE_PATH = "/dashboard/administrator/students";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const filters = parseStudentFilters(await searchParams);

  const [page, options] = await Promise.all([
    listStudents(filters),
    getStudentFormOptions(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Students"
        title="Student directory"
        description="Search every learner in the school, filter by class or status, and open a profile to see guardians, history and documents."
        actions={
          <Button asChild>
            <Link href={`${BASE_PATH}/new`}>
              <Plus className="size-4" aria-hidden />
              Add student
            </Link>
          </Button>
        }
      />

      <StudentDirectory
        page={page}
        filters={filters}
        options={options}
        basePath={BASE_PATH}
        canManage
      />
    </div>
  );
}
