import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquarePlus, Star } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { EvaluationFilters } from "@/features/evaluations/components/evaluation-filters";
import { EvaluationList } from "@/features/evaluations/components/evaluation-list";
import { parseEvaluationFilters } from "@/features/evaluations/schemas/evaluation";
import {
  getEvaluationStudentOptions,
  listManagerEvaluations,
} from "@/features/evaluations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Evaluations",
};

export const instant = false;

export default async function AdminEvaluationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const params = await searchParams;
  const filters = parseEvaluationFilters(params);

  const [options, evaluations] = await Promise.all([
    getEvaluationStudentOptions(),
    listManagerEvaluations(filters),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Evaluations"
        description="Record structured academic feedback for students and share it with their guardians."
        actions={
          <Button asChild>
            <Link href="/dashboard/administrator/evaluations/new">
              <MessageSquarePlus className="size-4" aria-hidden />
              Record evaluation
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Find evaluations"
        description="Filter by class, section, category or student."
      >
        <EvaluationFilters options={options} filters={filters} />
      </SectionCard>

      <SectionCard
        title="Recorded evaluations"
        description="Staff-only notes are hidden from the student and guardian portals."
      >
        {evaluations.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No evaluations yet"
            description="Record the first evaluation, or adjust the filters above."
          />
        ) : (
          <EvaluationList
            evaluations={evaluations}
            editHref={(evaluation) =>
              `/dashboard/administrator/evaluations/${evaluation.id}/edit`
            }
          />
        )}
      </SectionCard>
    </div>
  );
}
