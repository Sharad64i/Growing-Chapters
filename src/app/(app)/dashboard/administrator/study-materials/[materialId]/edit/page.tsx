import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StudyMaterialForm } from "@/features/study-materials/components/study-material-form";
import {
  getStudyMaterial,
  getStudyMaterialOptions,
} from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit study material",
};

export const instant = false;

export default async function EditStudyMaterialPage({
  params,
}: {
  params: Promise<{ materialId: string }>;
}) {
  await requireRoleAccess("administrator");
  const { materialId } = await params;

  const [material, options] = await Promise.all([
    getStudyMaterial(materialId),
    getStudyMaterialOptions(),
  ]);

  if (!material || !material.canManage) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Edit study material"
        description={material.title}
      />

      <SectionCard title="Material details">
        <StudyMaterialForm
          mode="edit"
          material={material}
          options={options}
          cancelHref="/dashboard/administrator/study-materials"
        />
      </SectionCard>
    </div>
  );
}
