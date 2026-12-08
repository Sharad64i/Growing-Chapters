import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { StudentProfileView } from "@/features/students/components/student-profile-view";
import { getStudentProfile } from "@/features/students/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Student profile",
};

export const instant = false;

const BASE_PATH = "/dashboard/administrator/students";

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { studentId } = await params;
  const profile = await getStudentProfile(studentId);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student profile"
        title={`${profile.student.first_name} ${profile.student.last_name}`}
        description={`Admission ${profile.student.admission_number}${
          profile.className
            ? ` · ${profile.className}${
                profile.sectionName ? ` · Section ${profile.sectionName}` : ""
              }`
            : ""
        }`}
        actions={
          <Button variant="outline" asChild>
            <Link href={BASE_PATH}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to directory
            </Link>
          </Button>
        }
      />

      <StudentProfileView profile={profile} basePath={BASE_PATH} canManage />
    </div>
  );
}
