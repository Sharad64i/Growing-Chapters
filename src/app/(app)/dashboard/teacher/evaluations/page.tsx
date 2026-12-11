import type { Metadata } from "next";
import { Star, Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EvaluationFilters } from "@/features/evaluations/components/evaluation-filters";
import { EvaluationForm } from "@/features/evaluations/components/evaluation-form";
import { EvaluationList } from "@/features/evaluations/components/evaluation-list";
import { parseEvaluationFilters } from "@/features/evaluations/schemas/evaluation";
import {
  getEvaluationStudentOptions,
  listTeacherEvaluations,
} from "@/features/evaluations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Evaluations",
};

export const instant = false;

export default async function TeacherEvaluationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const params = await searchParams;
  const filters = parseEvaluationFilters(params);

  const [options, evaluations] = await Promise.all([
    getEvaluationStudentOptions(),
    listTeacherEvaluations(filters),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Evaluations"
        description="Record structured feedback for the students you teach and share it with their guardians."
      />

      {!options.teacherId || options.students.length === 0 ? (
        <SectionCard
          title="No students yet"
          description="Evaluations are recorded against the students you teach."
        >
          <EmptyState
            icon={Users}
            title="Nothing to evaluate yet"
            description="Ask a school administrator to assign you to a class and academic year. You can then record evaluations here."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Record a new evaluation"
          description="Only students in the classes you teach are listed."
        >
          <EvaluationForm
            mode="create"
            students={options.students}
            cancelHref="/dashboard/teacher/evaluations"
          />
        </SectionCard>
      )}

      <SectionCard
        title="Find evaluations"
        description="Filter the feedback recorded for your students."
      >
        <EvaluationFilters options={options} filters={filters} />
      </SectionCard>

      <SectionCard
        title="Evaluations for my students"
        description="You can edit and delete the evaluations you recorded."
      >
        {evaluations.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No evaluations yet"
            description="Record your first evaluation using the form above."
          />
        ) : (
          <EvaluationList
            evaluations={evaluations}
            editHref={(evaluation) =>
              `/dashboard/teacher/evaluations/${evaluation.id}/edit`
            }
          />
        )}
      </SectionCard>
    </div>
  );
}
