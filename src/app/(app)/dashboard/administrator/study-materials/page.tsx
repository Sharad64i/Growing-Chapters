import type { Metadata } from "next";
import Link from "next/link";
import { Plus, BookOpenCheck } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { StudyMaterialList } from "@/features/study-materials/components/study-material-list";
import { parseStudyMaterialFilters } from "@/features/study-materials/schemas/study-material";
import {
  getStudyMaterialOptions,
  listManagerStudyMaterials,
} from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { StudyMaterialFilters } from "@/features/study-materials/components/study-material-filters";

export const metadata: Metadata = {
  title: "Study material",
};

export const instant = false;

export default async function AdminStudyMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("administrator");

  const params = await searchParams;
  const filters = parseStudyMaterialFilters(params);

  const [options, materials] = await Promise.all([
    getStudyMaterialOptions(),
    listManagerStudyMaterials(filters),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Study material"
        description="Publish notes, documents, videos and links to classes, then review what each teacher has shared."
        actions={
          <Button asChild>
            <Link href="/dashboard/administrator/study-materials/new">
              <Plus className="size-4" aria-hidden />
              Add study material
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Find material"
        description="Filter by year, class, section or subject."
      >
        <StudyMaterialFilters options={options} filters={filters} />
      </SectionCard>

      <SectionCard
        title="Published material"
        description="Drafts are visible to school managers and their author only."
      >
        {materials.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="No study material yet"
            description="Add the first resource for a class, or adjust the filters above."
          />
        ) : (
          <StudyMaterialList
            materials={materials}
            editHref={(material) =>
              `/dashboard/administrator/study-materials/${material.id}/edit`
            }
          />
        )}
      </SectionCard>
    </div>
  );
}
