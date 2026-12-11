import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EvaluationForm } from "@/features/evaluations/components/evaluation-form";
import { getEvaluationRecord } from "@/features/evaluations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit evaluation",
};

export const instant = false;

export default async function TeacherEditEvaluationPage({
  params,
}: {
  params: Promise<{ evaluationId: string }>;
}) {
  await requireRoleAccess("teacher");

  const { evaluationId } = await params;
  const evaluation = await getEvaluationRecord(evaluationId);

  if (!evaluation || !evaluation.canEdit) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Edit evaluation"
        description="Update the feedback or change who can read it."
      />

      <SectionCard title="Evaluation details">
        <EvaluationForm
          mode="edit"
          evaluation={evaluation}
          students={[]}
          cancelHref="/dashboard/teacher/evaluations"
        />
      </SectionCard>
    </div>
  );
}
