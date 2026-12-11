import type { Metadata } from "next";
import { Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EvaluationForm } from "@/features/evaluations/components/evaluation-form";
import { getEvaluationStudentOptions } from "@/features/evaluations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Record evaluation",
};

export const instant = false;

export default async function AdminNewEvaluationPage() {
  await requireRoleAccess("administrator");
  const options = await getEvaluationStudentOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Record evaluation"
        description="Capture structured feedback for a student and choose who can read it."
      />

      <SectionCard
        title="Evaluation details"
        description="Only students in this school are listed."
      >
        {options.students.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students yet"
            description="Add students to the school before recording evaluations."
          />
        ) : (
          <EvaluationForm
            mode="create"
            students={options.students}
            cancelHref="/dashboard/administrator/evaluations"
          />
        )}
      </SectionCard>
    </div>
  );
}
