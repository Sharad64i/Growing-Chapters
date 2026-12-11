import type { Metadata } from "next";
import { BookOpenCheck } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StudyMaterialList } from "@/features/study-materials/components/study-material-list";
import { listStudentStudyMaterials } from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Study material",
};

export const instant = false;

export default async function StudentStudyMaterialsPage() {
  await requireRoleAccess("student");

  const materials = await listStudentStudyMaterials();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="Study material"
        description="Notes, worksheets, videos and links shared with your class."
      />

      <SectionCard
        title="Shared with my class"
        description="Only published material for your current class and section appears here."
      >
        {materials.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="No study material yet"
            description="When your teachers publish resources for your class, they will appear here."
          />
        ) : (
          <StudyMaterialList materials={materials} />
        )}
      </SectionCard>
    </div>
  );
}
