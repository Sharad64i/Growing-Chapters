import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { getParentPortalContext, listAssignmentsForStudent } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Assignments" };
export const instant = false;

export default async function ParentAssignmentsPage() {
  await requireRoleAccess("parent");
  const portal = await getParentPortalContext();
  const children = portal?.linkedStudents ?? [];
  const summaries = await Promise.all(children.map(async (s) => ({ student: s, items: await listAssignmentsForStudent(s.id) })));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Progress" title="Assignments" description="Assignments and submission status for your linked children." />
      <SectionCard title="Assignments by child" description="Open a child to see full assignment details.">
        {summaries.length === 0 ? <EmptyState icon={ClipboardList} title="No linked children" description="Once your account is linked to a child, assignments will appear here." /> : (
          <ul className="divide-y divide-border">
            {summaries.map(({ student, items }) => (
              <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div><p className="font-medium text-foreground">{student.first_name} {student.last_name}</p><p className="text-xs text-muted-foreground">{items.length > 0 ? `${items.length} assignment(s)` : "No assignments yet"}</p></div>
                <Button size="sm" variant="outline" asChild><Link href={`/dashboard/parent/children/${student.id}`}>View details</Link></Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
