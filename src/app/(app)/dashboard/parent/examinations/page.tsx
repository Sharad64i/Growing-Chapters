import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { getParentPortalContext, listResultsForStudent } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Results" };
export const instant = false;

export default async function ParentResultsPage() {
  await requireRoleAccess("parent");
  const portal = await getParentPortalContext();
  const children = portal?.linkedStudents ?? [];
  const summaries = await Promise.all(children.map(async (s) => ({ student: s, items: await listResultsForStudent(s.id) })));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Progress" title="Examination results & marks" description="Published results and marks for your linked children." />
      <SectionCard title="Results by child" description="Open a child to see full results.">
        {summaries.length === 0 ? <EmptyState icon={GraduationCap} title="No linked children" description="Once your account is linked to a child, results will appear here." /> : (
          <ul className="divide-y divide-border">
            {summaries.map(({ student, items }) => (
              <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div><p className="font-medium text-foreground">{student.first_name} {student.last_name}</p><p className="text-xs text-muted-foreground">{items.length > 0 ? `${items.length} result(s)` : "No results yet"}</p></div>
                <Button size="sm" variant="outline" asChild><Link href={`/dashboard/parent/children/${student.id}`}>View details</Link></Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
