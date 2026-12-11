import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { HomeworkFilters } from "@/features/homework/components/homework-filters";
import { HomeworkList } from "@/features/homework/components/homework-list";
import { parseHomeworkFilters } from "@/features/homework/schemas/homework";
import {
  getHomeworkOptions,
  listManagerHomeworks,
} from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Homework",
};

export const instant = false;

export default async function AdminHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const params = await searchParams;
  const filters = parseHomeworkFilters(params);

  const [options, homeworks] = await Promise.all([
    getHomeworkOptions(),
    listManagerHomeworks(filters),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Homework"
        description="Set homework for classes, review submissions and leave feedback."
        actions={
          <Button asChild>
            <Link href="/dashboard/administrator/homework/new">
              <Plus className="size-4" aria-hidden />
              Set homework
            </Link>
          </Button>
        }
      />

      <SectionCard title="Find homework" description="Filter by year, class, section or subject.">
        <HomeworkFilters options={options} filters={filters} />
      </SectionCard>

      <SectionCard
        title="All homework"
        description="Drafts are visible to school managers and their author only."
      >
        {homeworks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No homework yet"
            description="Set the first homework, or adjust the filters above."
          />
        ) : (
          <HomeworkList
            homeworks={homeworks}
            showTeacher
            detailLabel="Submissions"
            editHref={(homework) =>
              `/dashboard/administrator/homework/${homework.id}/edit`
            }
            detailHref={(homework) =>
              `/dashboard/administrator/homework/${homework.id}`
            }
          />
        )}
      </SectionCard>
    </div>
  );
}
