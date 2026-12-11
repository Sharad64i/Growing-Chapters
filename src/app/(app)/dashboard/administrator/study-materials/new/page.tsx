import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StudyMaterialForm } from "@/features/study-materials/components/study-material-form";
import { getStudyMaterialOptions } from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Add study material",
};

export const instant = false;

export default async function NewStudyMaterialPage() {
  await requireRoleAccess("administrator");
  const options = await getStudyMaterialOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Add study material"
        description="Upload a document, link a web resource or write a note for a class."
      />

      <SectionCard
        title="Material details"
        description="Students only see material once it is published."
      >
        <StudyMaterialForm
          mode="create"
          options={options}
          cancelHref="/dashboard/administrator/study-materials"
        />
      </SectionCard>
    </div>
  );
}
