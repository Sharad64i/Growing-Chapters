import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";
import { listAnnouncements } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { Bell } from "lucide-react";

export const metadata: Metadata = { title: "Announcements" };
export const instant = false;

export default async function ParentAnnouncementsPage() {
  await requireRoleAccess("parent");
  const announcements = await listAnnouncements(["all", "parents"]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="School" title="Announcements" description="School announcements shared with families." />
      <SectionCard title="All announcements" description="Latest school updates.">
        {announcements.length === 0 ? <EmptyState icon={Bell} title="No announcements" description="School announcements will appear here." /> : (
          <ul className="divide-y divide-border">
            {announcements.map((a) => (
              <li key={a.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{a.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground whitespace-pre-wrap">{a.body}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{new Date(a.published_at).toLocaleDateString()}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
