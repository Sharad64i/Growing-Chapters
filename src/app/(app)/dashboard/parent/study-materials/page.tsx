import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenCheck } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { StudyMaterialList } from "@/features/study-materials/components/study-material-list";
import {
  listParentStudyMaterialChildren,
  listParentStudyMaterials,
} from "@/features/study-materials/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Study material",
};

export const instant = false;

function firstParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  const entry = Array.isArray(value) ? value[0] : value;
  const trimmed = entry?.trim();
  return trimmed ? trimmed : undefined;
}

export default async function ParentStudyMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("parent");

  const params = await searchParams;
  const requested = firstParam(params, "studentId");

  const children = await listParentStudyMaterialChildren();

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Progress" title="Study material" />
        <SectionCard title="No linked children">
          <EmptyState
            icon={BookOpenCheck}
            title="No linked children yet"
            description="A child's study material appears once a verified guardian link is in place."
          />
        </SectionCard>
      </div>
    );
  }

  const selected = children.find((child) => child.id === requested) ?? children[0];
  const materials = await listParentStudyMaterials(selected.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Study material"
        description={`Resources shared with ${selected.name}.`}
      />

      <SectionCard
        title="Switch child"
        description="Only verified linked children are shown."
      >
        <div className="flex flex-wrap gap-2">
          {children.map((child) => (
            <Button
              key={child.id}
              variant={child.id === selected.id ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={`/dashboard/parent/study-materials?studentId=${child.id}`}>
                {child.name}
              </Link>
            </Button>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Shared with this class"
        description="Only published material for the child's current class and section."
      >
        {materials.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="No study material yet"
            description="When teachers publish resources for this class, they will appear here."
          />
        ) : (
          <StudyMaterialList materials={materials} />
        )}
      </SectionCard>
    </div>
  );
}
