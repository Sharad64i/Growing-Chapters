import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { MyGuardianProfileForm } from "@/features/parents/components/my-guardian-profile-form";
import { getParentPortalContext } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "My profile" };
export const instant = false;

export default async function ParentProfilePage() {
  await requireRoleAccess("parent");
  const portal = await getParentPortalContext();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="My profile" description="Update your guardian contact details." />
      <SectionCard title="Guardian profile" description="These details are used by the school to contact you.">
        {portal ? <MyGuardianProfileForm guardian={portal.guardian} /> : <p className="text-sm text-muted-foreground">No guardian profile is linked to your account yet.</p>}
      </SectionCard>
    </div>
  );
}
