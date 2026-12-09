import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, CalendarCheck, GraduationCap, MessageSquare, UserRound } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getParentPortalContext, listAnnouncements, listMessagesForGuardian } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Parent dashboard" };
export const instant = false;

export default async function ParentDashboardPage() {
  await requireRoleAccess("parent");
  const [portal, announcements, messages] = await Promise.all([
    getParentPortalContext(),
    listAnnouncements(["all", "parents"]),
    listMessagesForGuardian(),
  ]);

  if (!portal) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Family overview" title="Parent portal" description="Your account is signed in, but no guardian profile is linked yet." />
        <SectionCard title="Awaiting setup" description="A school administrator needs to link your account to a guardian record.">
          <p className="text-sm text-muted-foreground">Once linked, you’ll be able to see your child’s attendance, assignments, results, feedback, and school announcements here.</p>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Family overview" title={`Welcome, ${portal.guardian.first_name}`} description="See your linked children, school updates, and messages." actions={<Button variant="outline" size="lg" asChild><Link href="/dashboard/parent/messages">Messages <ArrowRight className="size-3.5" aria-hidden /></Link></Button>} />

      <SectionCard title="Your children" description="Only students linked to your guardian account are shown.">
        {portal.linkedStudents.length === 0 ? (
          <EmptyState icon={UserRound} title="No linked students" description="Ask the school administrator to link your guardian account to your child." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {portal.linkedStudents.map((student) => (
              <div key={student.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-heading text-base font-semibold text-foreground">{student.first_name} {student.last_name}</p>
                    <p className="text-sm text-muted-foreground">{student.className ?? "Class not assigned"}{student.sectionName ? ` · Section ${student.sectionName}` : ""}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="outline">{student.relationship}</Badge>{student.isPrimary ? <Badge>Primary</Badge> : null}</div>
                  </div>
                  <Button size="sm" asChild><Link href={`/dashboard/parent/children/${student.id}`}>Open</Link></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="School announcements" description="Updates from your school" action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/parent/announcements">View all</Link></Button>}>
          {announcements.length === 0 ? <p className="text-sm text-muted-foreground">No announcements yet.</p> : (
            <ul className="divide-y divide-border">
              {announcements.slice(0, 4).map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-foreground">{a.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{a.body}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Recent messages" description="Communication from school" action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/parent/messages">Open inbox</Link></Button>}>
          {messages.length === 0 ? <p className="text-sm text-muted-foreground">No messages yet.</p> : (
            <ul className="divide-y divide-border">
              {messages.slice(0, 4).map((m) => (
                <li key={m.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-foreground">{m.subject}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{m.body}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Quick links" description="Information available for your linked children.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/dashboard/parent/announcements", label: "Announcements", icon: Bell },
            { href: "/dashboard/parent/messages", label: "Messages", icon: MessageSquare },
            { href: "/dashboard/parent/academics", label: "Attendance & schedule", icon: CalendarCheck },
            { href: "/dashboard/parent/examinations", label: "Results & reports", icon: GraduationCap },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium hover:bg-muted/40">
              <item.icon className="size-4 text-primary" aria-hidden /> {item.label}
            </Link>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
