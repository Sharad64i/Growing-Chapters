import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ParentMessageForm } from "@/features/parents/components/parent-message-form";
import { getParentPortalContext, listMessagesForGuardian } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { MessageSquare } from "lucide-react";

export const metadata: Metadata = { title: "Messages" };
export const instant = false;

export default async function ParentMessagesPage() {
  await requireRoleAccess("parent");
  const [portal, messages] = await Promise.all([getParentPortalContext(), listMessagesForGuardian()]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Communication" title="Messages" description="Messages between you and the school. Sensitive wellbeing or safety records are not shared here." />

      <SectionCard title="Send a message" description="Contact the school about your child.">
        {portal ? <ParentMessageForm students={portal.linkedStudents.map((s) => ({ id: s.id, first_name: s.first_name, last_name: s.last_name }))} /> : <p className="text-sm text-muted-foreground">Your guardian profile must be linked before you can send messages.</p>}
      </SectionCard>

      <SectionCard title="Message history" description="Messages linked to your guardian account.">
        {messages.length === 0 ? <EmptyState icon={MessageSquare} title="No messages yet" description="Messages you send or receive will appear here." /> : (
          <ul className="divide-y divide-border">
            {messages.map((m) => (
              <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{m.subject}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground whitespace-pre-wrap">{m.body}</p>
                    <p className="mt-2 text-xs text-muted-foreground">From: {m.sender_role} · {new Date(m.created_at).toLocaleString()}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
