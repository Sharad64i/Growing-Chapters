import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { StudentForm } from "@/features/students/components/student-form";
import { getStudentFormOptions } from "@/features/students/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Add student",
};

export const instant = false;

export default async function NewStudentPage() {
  await requireRoleAccess("administrator");

  const options = await getStudentFormOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Students"
        title="Add a student"
        description="Create the student record, place them in a class, and link a guardian from their profile."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/students">
              <ArrowLeft className="size-4" aria-hidden />
              Back to directory
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Student details"
        description="Fields marked with an asterisk are required."
      >
        <StudentForm mode="create" options={options} />
      </SectionCard>
    </div>
  );
}
