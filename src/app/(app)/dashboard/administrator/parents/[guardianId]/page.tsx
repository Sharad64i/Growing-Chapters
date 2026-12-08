import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GuardianInviteForm } from "@/features/parents/components/guardian-invite-form";
import { GuardianProfileForm } from "@/features/parents/components/guardian-profile-form";
import { LinkGuardianStudentForm } from "@/features/parents/components/link-guardian-student-form";
import { unlinkGuardianStudentAction } from "@/features/parents/server/actions";
import { getGuardianProfileForAdmin, getStudentsForGuardianLinking } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Guardian profile" };
export const instant = false;

export default async function GuardianDetailPage({ params }: { params: Promise<{ guardianId: string }> }) {
  await requireRoleAccess("administrator");
  const { guardianId } = await params;
  const [profile, students] = await Promise.all([getGuardianProfileForAdmin(guardianId), getStudentsForGuardianLinking()]);
  if (!profile) notFound();
  const { guardian } = profile;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Guardian profile" title={`${guardian.first_name} ${guardian.last_name}`} description={guardian.user_id ? "Portal account linked" : "No portal account yet"} actions={<Button variant="outline" asChild><Link href="/dashboard/administrator/parents"><ArrowLeft className="size-4" aria-hidden />Back</Link></Button>} />

      <SectionCard title="Guardian details" description="Contact and profile information.">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">{guardian.user_id ? <Badge>Account linked</Badge> : <Badge variant="outline">No account</Badge>}</div>
          <Disclosure summary="Edit guardian details"><GuardianProfileForm guardian={guardian} /></Disclosure>
        </div>
      </SectionCard>

      <SectionCard title="Portal access" description="Invite this guardian to sign in to the parent portal.">
        {guardian.user_id ? <p className="text-sm text-muted-foreground">This guardian already has a linked sign-in account.</p> : <Disclosure summary="Send invitation"><GuardianInviteForm guardianId={guardian.id} defaultFirstName={guardian.first_name} defaultLastName={guardian.last_name} defaultEmail={guardian.email} /></Disclosure>}
      </SectionCard>

      <SectionCard title="Linked students" description="A guardian can be linked to multiple students.">
        <div className="space-y-3">
          <Disclosure summary="Link a student"><LinkGuardianStudentForm guardianId={guardian.id} students={students} /></Disclosure>
          {profile.linkedStudents.length === 0 ? <EmptyState icon={Users} title="No linked students" description="Link this guardian to a student so they can see progress in the parent portal." /> : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {profile.linkedStudents.map((s) => (
                <li key={s.linkId} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <div>
                    <p className="font-medium">{s.first_name} {s.last_name} <Badge variant="outline">{s.relationship}</Badge> {s.isPrimary ? <Badge>Primary</Badge> : null}</p>
                    <p className="text-xs text-muted-foreground">Admission {s.admission_number}</p>
                  </div>
                  <DeleteForm action={unlinkGuardianStudentAction} fields={{ link_id: s.linkId, guardian_id: guardian.id }} label="Remove" confirmMessage="Remove this guardian-student link?" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
