import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Building2, CalendarDays, GraduationCap, Megaphone, Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { getAdminOverview } from "@/features/dashboard/server/admin-overview";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Administrator dashboard" };
export const instant = false;

export default async function AdministratorDashboardPage() {
  const context = await requireRoleAccess("administrator");
  const overview = await getAdminOverview();

  const name = context.profile?.firstName ?? "Administrator";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={overview.academicYear ? `School overview Â· ${overview.academicYear}` : "School overview"}
        title={`Welcome back, ${name}`}
        description="A clear view of your school, people, and the tasks that need attention."
        actions={
          <>
            <Button variant="outline" size="lg" asChild>
              <Link href="/dashboard/administrator/school">School settings <ArrowRight className="size-3.5" aria-hidden /></Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/dashboard/administrator/students">Manage students <ArrowRight className="size-3.5" aria-hidden /></Link>
            </Button>
          </>
        }
      />

      <StatGrid
        stats={[
          { label: "Students", value: String(overview.students), detail: "Active student records", tone: "neutral" },
          { label: "Teachers", value: String(overview.teachers), detail: "Teacher records", tone: "neutral" },
          { label: "Parents / guardians", value: String(overview.parents), detail: "Guardian records", tone: "neutral" },
          { label: "Classes & sections", value: `${overview.classes} / ${overview.sections}`, detail: overview.academicYear ? `Academic year: ${overview.academicYear}` : "No current academic year", tone: overview.academicYear ? "neutral" : "warning" },
        ]}
        icons={[Users, GraduationCap, Users, CalendarDays]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title="Management" description="Core school setup and people management." >
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { href: "/dashboard/administrator/students", label: "Student management", desc: "Records, enrollment, guardians, documents", icon: Users },
              { href: "/dashboard/administrator/teachers", label: "Teacher management", desc: "Profiles, invitations, assignments", icon: GraduationCap },
              { href: "/dashboard/administrator/parents", label: "Parent/guardian management", desc: "Guardians, invitations, student links", icon: Users },
              { href: "/dashboard/administrator/academics", label: "Classes & sections", desc: "Academic structure and class groups", icon: BookOpen },
              { href: "/dashboard/administrator/academics", label: "Subjects", desc: "Subject catalog and codes", icon: BookOpen },
              { href: "/dashboard/administrator/school", label: "Academic year & school profile", desc: "Years, terms, school settings", icon: Building2 },
            ].map((item) => (
              <Link key={item.label} href={item.href} className="flex items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/40">
                <item.icon className="mt-0.5 size-4 text-primary" aria-hidden />
                <div><p className="text-sm font-medium text-foreground">{item.label}</p><p className="text-xs text-muted-foreground">{item.desc}</p></div>
              </Link>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Pending admin tasks" description="Items that may need attention.">
          {overview.pendingTasks.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No pending tasks" description="Key setup items look good right now." />
          ) : (
            <ul className="space-y-2">
              {overview.pendingTasks.map((task) => (
                <li key={task} className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground">{task}</li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Recent announcements" description="School announcements visible to the community." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/administrator/notifications">Manage</Link></Button>}>
        {overview.recentAnnouncements.length === 0 ? (
          <EmptyState icon={Megaphone} title="No announcements yet" description="Announcements published by the school will appear here." />
        ) : (
          <ul className="divide-y divide-border">
            {overview.recentAnnouncements.map((a) => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-foreground">{a.title}</p>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{a.body}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}


