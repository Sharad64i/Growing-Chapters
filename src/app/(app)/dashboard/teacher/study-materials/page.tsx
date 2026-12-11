import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenCheck } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { StudyMaterialForm } from "@/features/study-materials/components/study-material-form";
import { StudyMaterialList } from "@/features/study-materials/components/study-material-list";
import {
  getStudyMaterialOptions,
  listTeacherStudyMaterials,
} from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Study material",
};

export const instant = false;

export default async function TeacherStudyMaterialsPage() {
  await requireRoleAccess("teacher");

  const [options, materials] = await Promise.all([
    getStudyMaterialOptions(),
    listTeacherStudyMaterials(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Study material"
        description="Share notes, worksheets, videos and links with the classes you teach."
      />

      {!options.teacherId || options.classes.length === 0 ? (
        <SectionCard
          title="No teaching assignments yet"
          description="Study material is published against the classes you teach."
        >
          <EmptyState
            icon={BookOpenCheck}
            title="Nothing to publish to yet"
            description="Ask a school administrator to assign you to a class and academic year. You can then upload material here."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Publish new material"
          description="Only classes and subjects assigned to you are listed."
        >
          <StudyMaterialForm
            mode="create"
            options={options}
            cancelHref="/dashboard/teacher/study-materials"
          />
        </SectionCard>
      )}

      <SectionCard
        title="Shared with my classes"
        description="Includes your drafts. Published items are visible to students and guardians."
      >
        {materials.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="No study material yet"
            description="Publish your first resource using the form above."
          />
        ) : (
          <StudyMaterialList
            materials={materials}
            editHref={(material) =>
              `/dashboard/teacher/study-materials/${material.id}/edit`
            }
          />
        )}
      </SectionCard>

      <p className="text-xs text-muted-foreground">
        Downloads are private and expire quickly.{" "}
        <Button asChild variant="link" className="h-auto p-0 text-xs">
          <Link href="/dashboard/teacher/timetable">Open your timetable</Link>
        </Button>
      </p>
    </div>
  );
}
