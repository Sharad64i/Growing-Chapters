import type { Metadata } from "next";
import { Star } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EvaluationList } from "@/features/evaluations/components/evaluation-list";
import { listStudentEvaluations } from "@/features/evaluations/server/queries";
import { getCurrentStudentContext } from "@/features/students/server/current-student";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Evaluations",
};

export const instant = false;

export default async function StudentEvaluationsPage() {
  await requireRoleAccess("student");

  const [context, evaluations] = await Promise.all([
    getCurrentStudentContext(),
    listStudentEvaluations(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="Evaluations"
        description="Teacher feedback shared with you and your guardian."
      />

      <SectionCard
        title="Feedback from my teachers"
        description="Academic, attendance and term feedback recorded for you."
      >
        {!context ? (
          <EmptyState
            icon={Star}
            title="No student profile linked"
            description="Ask a school administrator to link your student profile before evaluations can appear."
          />
        ) : evaluations.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No evaluations yet"
            description="When your teachers record feedback for you, it will appear here."
          />
        ) : (
          <EvaluationList
            evaluations={evaluations}
            variant="cards"
            showStudent={false}
          />
        )}
      </SectionCard>
    </div>
  );
}
