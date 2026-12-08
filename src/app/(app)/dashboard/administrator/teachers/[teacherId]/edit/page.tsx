import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TeacherForm } from "@/features/teachers/components/teacher-form";
import { getTeacherProfile } from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit teacher",
};

export const instant = false;

export default async function EditTeacherPage({
  params,
}: {
  params: Promise<{ teacherId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { teacherId } = await params;
  const profile = await getTeacherProfile(teacherId);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title={`Edit ${profile.teacher.first_name} ${profile.teacher.last_name}`}
        description="Update staff details and contact information."
        actions={
          <Button variant="outline" asChild>
            <Link href={`/dashboard/administrator/teachers/${teacherId}`}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to profile
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Teacher details"
        description="Keep employment and contact details up to date."
      >
        <TeacherForm mode="edit" teacher={profile.teacher} />
      </SectionCard>
    </div>
  );
}
