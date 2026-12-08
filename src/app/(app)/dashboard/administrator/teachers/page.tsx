import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { TeacherDirectory } from "@/features/teachers/components/teacher-directory";
import { parseTeacherFilters } from "@/features/teachers/server/filters";
import { listTeachers } from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Teachers",
};

export const instant = false;

const BASE_PATH = "/dashboard/administrator/teachers";

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const filters = parseTeacherFilters(await searchParams);
  const page = await listTeachers(filters);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Teacher directory"
        description="Manage staff records, teaching assignments, and account access."
        actions={
          <Button asChild>
            <Link href={`${BASE_PATH}/new`}>
              <Plus className="size-4" aria-hidden />
              Add teacher
            </Link>
          </Button>
        }
      />

      <TeacherDirectory
        page={page}
        filters={filters}
        basePath={BASE_PATH}
        canManage
      />
    </div>
  );
}
