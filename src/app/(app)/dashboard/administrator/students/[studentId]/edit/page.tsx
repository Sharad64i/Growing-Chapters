import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { StudentForm } from "@/features/students/components/student-form";
import {
  getStudentFormOptions,
  getStudentProfile,
} from "@/features/students/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit student",
};

export const instant = false;

export default async function EditStudentPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { studentId } = await params;
  const [profile, options] = await Promise.all([
    getStudentProfile(studentId),
    getStudentFormOptions(),
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Students"
        title={`Edit ${profile.student.first_name} ${profile.student.last_name}`}
        description="Update personal details, placement and contact information."
        actions={
          <Button variant="outline" asChild>
            <Link href={`/dashboard/administrator/students/${studentId}`}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to profile
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Student details"
        description="Changing the class updates the current academic year's enrollment."
      >
        <StudentForm
          mode="edit"
          student={profile.student}
          options={options}
        />
      </SectionCard>
    </div>
  );
}
