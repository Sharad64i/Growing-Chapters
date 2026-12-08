import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { getParentPortalContext, listAttendanceForStudent } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Attendance" };
export const instant = false;

export default async function ParentAttendancePage() {
  await requireRoleAccess("parent");
  const portal = await getParentPortalContext();
  const children = portal?.linkedStudents ?? [];

  const summaries = await Promise.all(children.map(async (s) => {
    const rows = await listAttendanceForStudent(s.id);
    const present = rows.filter((r) => r.status === "present").length;
    return { student: s, total: rows.length, present, rate: rows.length ? Math.round((present / rows.length) * 100) : null };
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Progress" title="Attendance" description="Attendance for your linked children." />
      <SectionCard title="Attendance by child" description="Open a child to see the full attendance record.">
        {summaries.length === 0 ? <EmptyState icon={CalendarCheck} title="No linked children" description="Once your account is linked to a child, attendance will appear here." /> : (
          <ul className="divide-y divide-border">
            {summaries.map(({ student, total, present, rate }) => (
              <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium text-foreground">{student.first_name} {student.last_name}</p>
                  <p className="text-xs text-muted-foreground">{rate !== null ? `${rate}% present (${present}/${total})` : "No attendance records yet"}</p>
                </div>
                <Button size="sm" variant="outline" asChild><Link href={`/dashboard/parent/children/${student.id}`}>View details</Link></Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
