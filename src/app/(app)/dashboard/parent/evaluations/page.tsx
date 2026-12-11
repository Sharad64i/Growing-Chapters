import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { EvaluationList } from "@/features/evaluations/components/evaluation-list";
import {
  listParentEvaluationChildren,
  listParentEvaluations,
} from "@/features/evaluations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Evaluations",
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

export default async function ParentEvaluationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("parent");

  const params = await searchParams;
  const requested = firstParam(params, "studentId");
  const children = await listParentEvaluationChildren();

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Progress" title="Evaluations" />
        <SectionCard title="No linked children">
          <EmptyState
            icon={Star}
            title="No linked children yet"
            description="A child's evaluations appear once a verified guardian link is in place."
          />
        </SectionCard>
      </div>
    );
  }

  const selected = children.find((child) => child.id === requested) ?? children[0];
  const evaluations = await listParentEvaluations(selected.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Evaluations"
        description={`Teacher feedback shared with you for ${selected.name}.`}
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
              <Link
                href={`/dashboard/parent/evaluations?studentId=${child.id}`}
              >
                {child.name}
              </Link>
            </Button>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Feedback from teachers"
        description="Only feedback shared with students and guardians is shown."
      >
        {evaluations.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No evaluations yet"
            description="When teachers record feedback for this child, it will appear here."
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
