import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { GuardianProfileForm } from "@/features/parents/components/guardian-profile-form";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Add guardian" };
export const instant = false;

export default async function NewGuardianPage() {
  await requireRoleAccess("administrator");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="People" title="Add a guardian" description="Create a guardian record and then link them to students." actions={<Button variant="outline" asChild><Link href="/dashboard/administrator/parents"><ArrowLeft className="size-4" aria-hidden />Back</Link></Button>} />
      <SectionCard title="Guardian details" description="Fields marked with an asterisk are required."><GuardianProfileForm /></SectionCard>
    </div>
  );
}
