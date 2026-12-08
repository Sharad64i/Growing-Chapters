import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { TeacherForm } from "@/features/teachers/components/teacher-form";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Add teacher",
};

export const instant = false;

export default async function NewTeacherPage() {
  await requireRoleAccess("administrator");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Add a teacher"
        description="Create a teacher record. You can link a sign-in account after the profile is created."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/teachers">
              <ArrowLeft className="size-4" aria-hidden />
              Back to directory
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Teacher details"
        description="Fields marked with an asterisk are required."
      >
        <TeacherForm mode="create" />
      </SectionCard>
    </div>
  );
}
